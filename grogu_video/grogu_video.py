"""圖片角色跳舞影片:用 ComfyUI 的 MiniMax H3 r2v,把原片的貓換成你圖片裡的角色。

用法:把本檔和一張角色圖(jpg / png / webp,檔名不限)放在同一個資料夾,開著 Comfy Desktop,然後執行
    python grogu_video.py          完整版(6 段,約 40 分鐘)
    python grogu_video.py --test   只做第 1 段(約 8 分鐘)
資料夾裡有多張圖時,指定要用哪一張:python grogu_video.py 圖檔名.png
原片 mp4 / mp3 會先找同一個資料夾,找不到就用 ComfyUI 的 input 資料夾。
成品在同資料夾的 output_圖檔名。中斷後重跑會接著做;想重做,先刪掉那個資料夾。
"""
import glob
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

HERE = os.path.dirname(os.path.abspath(__file__))
COMFY = r"D:\115-02-zzz\Comfy-Desktop\ComfyUI-Installs\ComfyUI\ComfyUI"  # 換電腦時改這裡
BASE = os.environ.get("COMFY_URL", "http://127.0.0.1:8188")

try:
    import av
    import numpy as np
    from PIL import Image
except ImportError:  # 一般的 python 沒有這些套件,改用 ComfyUI 自帶的
    venv = os.path.join(COMFY, ".venv", "Scripts", "python.exe")
    if not os.path.exists(venv) or os.path.normcase(sys.executable) == os.path.normcase(venv):
        sys.exit("缺少套件,請執行:pip install av numpy pillow")
    sys.exit(subprocess.call([venv, os.path.abspath(__file__), *sys.argv[1:]]))

W, H, FPS, SEG, RATE = 480, 864, 24, 124, 32000

VIDEO_PROMPT = (
    "<Video 1> is only a motion guide. Generate a new video in which the character from <Picture 1> is the one and "
    "only dancer. Keep its exact face, hair or fur, colors, clothing and body proportions. It copies the body poses, "
    "hand movements, turns, steps toward and away from the camera, framing and timing of <Video 1>, lip-syncing to "
    "<Audio 1>. The original performer from <Video 1> must not appear anywhere. Keep the kitchen from <Picture 1>. "
    "Static camera, photorealistic, vertical video.")

CHARACTER_PROMPT = (
    "Remove the cat from <Picture 1> completely and put the main character from <Picture 2> in its place, with the "
    "same face, features, colors and clothing. It stands tall on two visible legs with both arms raised in the same "
    "pose as the cat, and fills the same height in the frame. Keep the kitchen, lighting and framing of <Picture 1> "
    "unchanged. Photorealistic.")


# ---------- 找檔案 ----------
def find(what, extensions, keywords=(), folders=()):
    for folder in (HERE, *folders):
        hits = [p for p in sorted(glob.glob(os.path.join(glob.escape(folder), "*")))
                if p.lower().endswith(extensions) and
                (not keywords or any(k in os.path.basename(p).lower() for k in keywords))]
        if len(hits) == 1:
            return hits[0]
        if hits:
            sys.exit(f"{folder} 裡有多個{what},只能留一個(圖片也可在指令後面加檔名指定):" + "、".join(os.path.basename(p) for p in hits))
    return None


# ---------- ComfyUI API ----------
def request(path, body=None, content_type="application/json"):
    req = urllib.request.Request(BASE + path, body, {"Content-Type": content_type})
    with urllib.request.urlopen(req, timeout=300) as r:
        return r.read()


def upload(path, name):
    """把檔案送進 ComfyUI 的 input 資料夾。"""
    boundary = uuid.uuid4().hex
    with open(path, "rb") as f:
        data = f.read()
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n'
            f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
            "Content-Type: application/octet-stream\r\n\r\n").encode() + data + f"\r\n--{boundary}--\r\n".encode()
    return json.loads(request("/upload/image", body, "multipart/form-data; boundary=" + boundary))["name"]


def node(cls, **inputs):
    return {"class_type": cls, "inputs": inputs}


def run(label, graph, save_to):
    """送出工作、等完成,把 'save' 節點的成品下載到 save_to。"""
    start = time.time()
    try:
        pid = json.loads(request("/prompt", json.dumps({"prompt": graph}).encode()))["prompt_id"]
    except urllib.error.HTTPError as e:
        sys.exit(f"{label} 被 ComfyUI 拒絕(多半是缺模型):\n" + e.read().decode()[:2000])
    print(f"{label} 生成中…", flush=True)
    while True:
        history = json.loads(request("/history/" + pid))
        if pid in history:
            break
        if time.time() - start > 3600:
            sys.exit(label + " 超過 1 小時,停止等待")
        time.sleep(10)
    result = history[pid]
    if result["status"]["status_str"] != "success":
        sys.exit(label + " 失敗:\n" + json.dumps(result["status"]["messages"])[-2000:])
    item = result["outputs"]["save"]["images"][0]
    query = urllib.parse.urlencode({k: item[k] for k in ("filename", "subfolder", "type")})
    data = request("/view?" + query)
    with open(save_to, "wb") as f:
        f.write(data)
    print(f"{label} 完成,{time.time() - start:.0f} 秒", flush=True)


# ---------- 影音處理 ----------
def read_video(path):
    with av.open(path) as c:
        return [(f.time, f.to_image()) for f in c.decode(video=0)], float(c.streams.video[0].average_rate)


def source_frames(path):
    """原片轉成 24 fps、480x864。"""
    frames, fps = read_video(path)
    out, j = [], 0
    for k in range(round((frames[-1][0] + 1 / fps) * FPS)):
        while j + 1 < len(frames) and frames[j + 1][0] <= k / FPS + 1e-6:
            j += 1
        out.append(frames[j][1].resize((W, H), Image.LANCZOS))
    return out


def read_audio(path):
    with av.open(path) as c:
        conv = av.AudioResampler(format="fltp", layout="stereo", rate=RATE)
        return np.concatenate([r.to_ndarray() for f in c.decode(audio=0) for r in conv.resample(f)], axis=1)


def write_media(path, images=None, audio=None, crf="17"):
    """images 寫成 h264;audio 寫成 aac(mp4)或 flac。"""
    with av.open(path, "w") as c:
        if images:
            v = c.add_stream("libx264", rate=FPS)
            v.width, v.height, v.pix_fmt, v.options = W, H, "yuv420p", {"crf": crf}
        if audio is not None:
            flac = path.endswith(".flac")
            a = c.add_stream("flac" if flac else "aac", rate=RATE, layout="stereo")
            if flac:
                a.format = "s16"
            else:
                a.bit_rate = 192000
        for im in images or []:
            c.mux(v.encode(av.VideoFrame.from_image(im)))
        if images:
            c.mux(v.encode())
        if audio is not None:
            for s in range(0, audio.shape[1], 1024):
                chunk = audio[:, s:s + 1024]
                if flac:
                    pcm = (np.clip(chunk, -1, 1) * 32767).astype("int16").T.reshape(1, -1)
                    frame = av.AudioFrame.from_ndarray(np.ascontiguousarray(pcm), format="s16", layout="stereo")
                else:
                    frame = av.AudioFrame.from_ndarray(np.ascontiguousarray(chunk), format="fltp", layout="stereo")
                frame.sample_rate, frame.pts = RATE, s
                c.mux(a.encode(frame))
            c.mux(a.encode())


# ---------- 兩個工作流程 ----------
def make_character(kitchen_name, who_name, save_to):
    """Qwen Image Edit:把原片畫面裡的貓換成圖片角色。"""
    run("角色圖", {
        "unet": node("UNETLoader", unet_name="qwen_image_2.1_int8_convrot.safetensors", weight_dtype="default"),
        "cache": node("QwenImage21Cache", model=["unet", 0], device="auto", dtype="default"),
        "clip": node("CLIPLoader", clip_name="qwen3vl_8b_int8_convrot.safetensors", type="qwen_image", device="default"),
        "vae": node("VAELoader", vae_name="qwen_image_2.1_vae_bf16.safetensors"),
        "img": node("LoadImage", image=kitchen_name),
        "who": node("LoadImage", image=who_name),
        "enc": node("TextEncodeQwenImage21", clip=["clip", 0], vae=["vae", 0], prompt=CHARACTER_PROMPT,
                    negative_prompt="", resolution=1024,
                    **{"images.image_1": ["img", 0], "images.image_2": ["who", 0]}),
        "k": node("KSampler", model=["cache", 0], positive=["enc", 0], negative=["enc", 1], latent_image=["enc", 2],
                  seed=7, steps=25, cfg=1.0, sampler_name="euler", scheduler="simple", denoise=1.0),
        "dec": node("VAEDecode", samples=["k", 0], vae=["vae", 0]),
        "save": node("SaveImage", images=["dec", 0], filename_prefix="grogu_script/character"),
    }, save_to)


def make_segment(i, total, character_name, video_name, audio_name, save_to):
    """MiniMax H3 reference-to-video:照 5 秒原片的動作生成角色。"""
    run(f"第 {i}/{total} 段", {
        "unet": node("UNETLoader", unet_name="minimax_h3_ref2va_pruned_int8_convrot.safetensors", weight_dtype="default"),
        "lora": node("LoraLoaderModelOnly", model=["unet", 0], strength_model=1.0,
                     lora_name="minimax_h3_ref2v_turbo_4step_v0.1_comfyui_bf16.safetensors"),
        "clip": node("CLIPLoader", clip_name="qwen3vl_32b_minimax_h3_nvfp4_awq.safetensors", type="minimax",
                     device="default"),
        "vae": node("VAELoader", vae_name="minimax_h3_video_vae_int8_convrot.safetensors"),
        "avae": node("VAELoader", vae_name="minimax_h3_audio_vae_fp32.safetensors"),
        "img": node("LoadImage", image=character_name),
        "src": node("LoadVideo", file=video_name),
        "parts": node("GetVideoComponents", video=["src", 0]),
        "music": node("LoadAudio", audio=audio_name),
        "cond": node("MiniMaxH3ReferenceToVideo", clip=["clip", 0], vae=["vae", 0], audio_vae=["avae", 0],
                     prompt=VIDEO_PROMPT, width=W, height=H, length=SEG, ref_image_size="max",
                     **{"ref_images.ref_image_0": ["img", 0], "ref_videos.ref_video_0": ["parts", 0],
                        "ref_video_audios.ref_video_audio_0": ["music", 0]}),
        "guide": node("MiniMaxH3AddGuide", positive=["cond", 0], latent=["cond", 1], audio=["music", 0],
                      audio_vae=["avae", 0], frame_idx=0),
        "sched": node("BasicScheduler", model=["lora", 0], scheduler="simple", steps=4, denoise=1.0),
        "sampler": node("KSamplerSelect", sampler_name="res_multistep"),
        "guider": node("BasicGuider", model=["lora", 0], conditioning=["guide", 0]),
        "noise": node("RandomNoise", noise_seed=40),
        "run": node("SamplerCustomAdvanced", noise=["noise", 0], guider=["guider", 0], sampler=["sampler", 0],
                    sigmas=["sched", 0], latent_image=["cond", 1]),
        "dec": node("VAEDecode", samples=["run", 0], vae=["vae", 0]),
        "video": node("CreateVideo", images=["dec", 0], fps=float(FPS)),
        "save": node("SaveVideo", video=["video", 0], filename_prefix=f"grogu_script/seg{i}", format="auto",
                     codec="auto"),
    }, save_to)


def main():
    test = "--test" in sys.argv
    inputs = (os.path.join(COMFY, "input"),)
    images = (".jpg", ".jpeg", ".png", ".webp")
    named = [a for a in sys.argv[1:] if not a.startswith("--")]
    if named:
        picture = os.path.join(HERE, named[0])
        if not (os.path.isfile(picture) and picture.lower().endswith(images)):
            sys.exit("找不到圖片:" + picture)
    else:
        picture = find("圖片", images)
    video = find("原片 mp4", (".mp4",), ("bad times",), inputs) or find("mp4", (".mp4",))
    music = find("音樂 mp3", (".mp3",), ("bad times",), inputs) or find("mp3", (".mp3",)) or video
    if not picture:
        sys.exit("找不到圖片:請放一張角色的 jpg / png / webp 在 " + HERE)
    if not video:
        sys.exit("找不到原片:請把要模仿的 mp4(和 mp3)放在 " + HERE)
    try:
        request("/queue")
    except OSError:
        sys.exit(f"連不到 ComfyUI({BASE}):請先開啟 Comfy Desktop")
    print(f"圖:{picture}\n原片:{video}\n音樂:{music}", flush=True)

    OUT = os.path.join(HERE, "output_" + os.path.splitext(os.path.basename(picture))[0])  # 每張圖各自一份
    os.makedirs(OUT, exist_ok=True)
    frames = source_frames(video)
    song = read_audio(music)
    total = (len(frames) + SEG - 1) // SEG
    todo = 1 if test else total

    character = os.path.join(OUT, "character.png")
    if not os.path.exists(character):
        kitchen = os.path.join(OUT, "kitchen.png")
        frames[min(66, len(frames) - 1)].save(kitchen)  # 原片第 66 幀:貓站直的畫面
        make_character(upload(kitchen, "grogu_run_kitchen.png"),
                       upload(picture, "grogu_run_who" + os.path.splitext(picture)[1].lower()), character)
    character_name = upload(character, "grogu_run_character.png")

    samples = SEG * RATE // FPS
    for i in range(1, todo + 1):
        part = os.path.join(OUT, f"part{i}.mp4")
        if os.path.exists(part):
            print(f"第 {i} 段已經有了,略過")
            continue
        clip = frames[(i - 1) * SEG:i * SEG]
        clip += [clip[-1]] * (SEG - len(clip))
        sound = song[:, (i - 1) * SEG * RATE // FPS:][:, :samples]
        sound = np.pad(sound, ((0, 0), (0, samples - sound.shape[1])))
        ref_video, ref_audio = os.path.join(OUT, f"ref{i}.mp4"), os.path.join(OUT, f"ref{i}.flac")
        write_media(ref_video, images=clip)
        write_media(ref_audio, audio=sound)
        make_segment(i, total, character_name, upload(ref_video, f"grogu_run_ref{i}.mp4"),
                     upload(ref_audio, f"grogu_run_ref{i}.flac"), part)

    result = [f for i in range(1, todo + 1) for _, f in read_video(os.path.join(OUT, f"part{i}.mp4"))[0]]
    result = result[:len(frames)]
    if not test and len(frames) == 723:
        result[702:] = [result[702]] * len(result[702:])  # 這支原片結尾是貼近鏡頭的定格
    target = os.path.join(OUT, "dance_test.mp4" if test else "dance_final.mp4")
    write_media(target, images=result, audio=song[:, :round(len(result) / FPS * RATE)], crf="18")
    print(f"完成:{target}({len(result) / FPS:.1f} 秒)")


if __name__ == "__main__":
    main()
