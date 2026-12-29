import asyncio
import os
import edge_tts

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "audio", "story")
os.makedirs(OUT_DIR, exist_ok=True)

# Distinct natural Thai neural voice profiles per character!
CLIPS = [
    {
        "file": "scene_1_holiday.mp3",
        "voice": "th-TH-NiwatNeural",
        "rate": "+2%",
        "pitch": "-2Hz",
        "text": "เห้อ... ทำงานเหนื่อยมาทั้งอาทิตย์ ในที่สุดวันนี้ก็ได้หยุดยาวสักที! อากาศดีแบบนี้จะให้นอนอุดอู้อยู่แต่ในบ้านได้ไง ลองโทรชวนไอ้บาสกับพี่เมย์ออกทริปขับรถขึ้นดอยลงทะเลกันดีกว่า!",
    },
    {
        "file": "scene_2_call_friend.mp3",
        "voice": "th-TH-NiwatNeural",
        "rate": "+5%",
        "pitch": "+1Hz",
        "text": "ฮัลโหลไอ้บาส! ตื่นหรือยังวะแก? วันนี้กูหยุดยาวว่ะ อยากชวนออกทริปขับรถไปเที่ยวกัน ขึ้นดอยผาสนจิบกาแฟ กางเต็นท์ย่างเนื้อ แล้วขับยาวลงอ่าวใต้เลย ไปด้วยกันไหม!",
    },
    {
        "file": "scene_3_bas_answer.mp3",
        "voice": "th-TH-NiwatNeural",
        "rate": "+12%",
        "pitch": "+22Hz",
        "text": "เฮ้ยยย! พูดจริงดิ?! กำลังเบื่ออยู่พอดีเลยเพื่อน! ไปสิรออะไรล่ะ เดี๋ยวกูเตรียมเตาปิ้งกับเนื้อย่างรอเลย มึงรีบเก็บของขึ้นท้ายรถแล้วแวะซื้อเสบียงตลาดสดก่อนนะ เดี๋ยวเจอกันที่จุดชมวิวบนดอยผาสน!",
    },
    {
        "file": "scene_4_may_tips.mp3",
        "voice": "th-TH-PremwadeeNeural",
        "rate": "+2%",
        "pitch": "+0Hz",
        "text": "จะออกทริปไกลกันแล้วเหรอ? พี่เตรียมกระเป๋าเดินทาง เต็นท์ กับชุดกาแฟวางไว้ในบ้านให้แล้วนะ อย่าลืมเก็บขึ้นท้ายรถให้ครบ แล้วขับผ่านด่านตำรวจทางหลวงก็ชะลอรถดีๆ ล่ะ ถ้ารถเปื้อนโคลนก็แวะล้างที่ปั๊มได้เลย!",
    },
    {
        "file": "scene_5_ready_go.mp3",
        "voice": "th-TH-NiwatNeural",
        "rate": "+4%",
        "pitch": "-1Hz",
        "text": "รับทราบเลยครับพี่เมย์! งั้นเดี๋ยวเก็บสัมภาระในบ้านขึ้นท้ายรถให้ครบ สตาร์ทเครื่อง เปิดเพลงชิลล์ๆ แล้วออกเดินทางไปเจอไอ้บาสกันเลย... ทางไกลรอเราอยู่!",
    },
    {
        "file": "npc_police_check.mp3",
        "voice": "th-TH-NiwatNeural",
        "rate": "-4%",
        "pitch": "-16Hz",
        "text": "สวัสดีครับ ขอตรวจสอบใบขับขี่และตรวจสภาพรถสักครู่นะครับ เดินทางปลอดภัยครับผม!",
    },
    {
        "file": "npc_police_flour.mp3",
        "voice": "th-TH-NiwatNeural",
        "rate": "+6%",
        "pitch": "-14Hz",
        "text": "เอ๊ะ?! กระสอบแป้งสาลีท้ายรถพวกนี้ไม่มีใบเสียภาษีนิครับ! หยุดรถเดี๋ยวนี้ครับ ขอตรวจยึดของกลาง!",
    },
]


async def main():
    for clip in CLIPS:
        out_path = os.path.join(OUT_DIR, clip["file"])
        if os.path.exists(out_path) and os.path.getsize(out_path) > 4000:
            print(f"Skipping existing {clip['file']} ({os.path.getsize(out_path):,} bytes)")
            continue
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(
                    clip["text"],
                    voice=clip["voice"],
                    rate=clip["rate"],
                    pitch=clip["pitch"],
                )
                await comm.save(out_path)
                size = os.path.getsize(out_path)
                print(f"Generated {clip['file']} ({size:,} bytes)")
                break
            except Exception as exc:
                print(f"Retry {attempt + 1} for {clip['file']}: {exc}")
                await asyncio.sleep(1.2)
        await asyncio.sleep(0.4)


if __name__ == "__main__":
    asyncio.run(main())
