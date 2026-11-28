#!/usr/bin/env python3
"""Generate 44 custom museum-grade 16:9 chapter SVG plates for NT first & last chapters
(complementing the 6 raster oil-painting plates for Matthew 1/28, John 1/21, Romans 1, Revelation 22)."""

import hashlib
import json
from pathlib import Path
from typing import Dict, List, Tuple

OUT_DIR = Path("public/data/images/nt")
MANIFEST_PATH = Path("public/data/images/manifest.json")

# (key, slug, chapter, palette, motif, caption_en, caption_zh_tw, caption_zh_cn)
NT_CHAPTER_PLATES: List[Tuple[str, str, int, str, str, str, str, str]] = [
    ("mark_1", "mark", 1, "desert", "jordan_dawn", "Desert Dawn Over the Jordan (Mark 1)", "曠野與約旦河的黎明（馬可福音 1）", "旷野与约旦河的黎明（马可福音 1）"),
    ("mark_16", "mark", 16, "gold", "empty_tomb_dawn", "Morning Light at the Stone Archway (Mark 16)", "清晨陽光映照石門（馬可福音 16）", "清晨阳光映照石门（马可福音 16）"),
    ("luke_1", "luke", 1, "amber", "sanctuary_incense", "Incense & Dawn Light in the Temple (Luke 1)", "聖殿清晨的馨香與晨光（路加福音 1）", "圣殿清晨的馨香与晨光（路加福音 1）"),
    ("luke_24", "luke", 24, "rose", "emmaus_road", "Evening Glow Along the Road to Emmaus (Luke 24)", "以馬忤斯路上的暮色微光（路加福音 24）", "以马忤斯路上的暮色微光（路加福音 24）"),
    ("acts_1", "acts", 1, "royal", "olivet_ascension", "Mount of Olives Under Golden Clouds (Acts 1)", "金雲映照下的橄欖山（使徒行傳 1）", "金云映照下的橄榄山（使徒行传 1）"),
    ("acts_28", "acts", 28, "ocean", "roman_harbor_beacon", "Harbor Beacon Along the Road to Rome (Acts 28)", "通往羅馬海岸的燈塔微光（使徒行傳 28）", "通往罗马海岸的灯塔微光（使徒行传 28）"),
    ("romans_16", "romans", 16, "sage", "olive_fellowship", "Olive Branches & Sealed Benediction (Romans 16)", "橄欖枝與末章祝福書卷（羅馬書 16）", "橄榄枝与末章祝福书卷（罗马书 16）"),
    ("1corinthians_1", "1corinthians", 1, "slate", "corinth_colonnade", "Corinthian Colonnade & Sanctuary Lamp (1 Corinthians 1)", "哥林多柱廊與聖所明燈（哥林多前書 1）", "哥林多柱廊与圣所明灯（哥林多前书 1）"),
    ("1corinthians_16", "1corinthians", 16, "amber", "harbor_lantern", "Steadfast Watch at the Evening Gate (1 Corinthians 16)", "守望與愛心的傍晚燈火（哥林多前書 16）", "守望与爱心的傍晚灯火（哥林多前书 16）"),
    ("2corinthians_1", "2corinthians", 1, "terracotta", "consolation_lamp", "Amber Lamp of Comfort in Quiet Study (2 Corinthians 1)", "靜室中安慰的暖燈（哥林多後書 1）", "静室中安慰的暖灯（哥林多后书 1）"),
    ("2corinthians_13", "2corinthians", 13, "gold", "trinity_benediction", "Threefold Radiance & Olive Peace (2 Corinthians 13)", "三一祝福的金色晨輝（哥林多後書 13）", "三一祝福的金色晨辉（哥林多后书 13）"),
    ("galatians_1", "galatians", 1, "desert", "arabian_horizon", "Quiet Horizons Beyond the Desert Ridge (Galatians 1)", "曠野遠山之間的啟示之光（加拉太書 1）", "旷野远山之间的启示之光（加拉太书 1）"),
    ("galatians_6", "galatians", 6, "harvest", "golden_harvest_fields", "Golden Sheaves at Sunset Harvest (Galatians 6)", "夕陽下成熟收割的麥田（加拉太書 6）", "夕阳下成熟收割的麦田（加拉太书 6）"),
    ("ephesians_1", "ephesians", 1, "cosmos", "heavenly_vault", "Celestial Vault & Royal Inheritance (Ephesians 1)", "天上基業與星辰穹蒼（以弗所書 1）", "天上基业与星辰穹苍（以弗所书 1）"),
    ("ephesians_6", "ephesians", 6, "slate", "watchtower_shield", "Citadel Watchtower & Shield of Light (Ephesians 6)", "守望高臺與信仰盾牌（以弗所書 6）", "守望高台与信仰盾牌（以弗所书 6）"),
    ("philippians_1", "philippians", 1, "parchment", "scroll_dawn_window", "Warm Sunlight Across Stone Window & Scroll (Philippians 1)", "石窗晨光與獄中書信（腓立比書 1）", "石窗晨光与狱中书信（腓立比书 1）"),
    ("philippians_4", "philippians", 4, "sage", "still_garden_peace", "Guarded Garden of Quiet Peace (Philippians 4)", "出人意外平安的靜謐庭園（腓立比書 4）", "出人意外平安的静谧庭园（腓立比书 4）"),
    ("colossians_1", "colossians", 1, "cosmos", "firstborn_creation", "Radiance of Creation Over Mountains & Sea (Colossians 1)", "群山海洋之上的創造榮光（歌羅西書 1）", "群山海洋之上的创造荣光（歌罗西书 1）"),
    ("colossians_4", "colossians", 4, "parchment", "open_door_arch", "Sunlit Stone Archway & Open Door (Colossians 4)", "敞開的福音石門與暖光（歌羅西書 4）", "敞开的福音石门与暖光（歌罗西书 4）"),
    ("1thessalonians_1", "1thessalonians", 1, "ocean", "aegean_beacon", "Aegean Sea Reflecting Northern Light (1 Thessalonians 1)", "愛琴海面上迴響的明光（帖撒羅尼迦前書 1）", "爱琴海面上回响的明光（帖撒罗尼迦前书 1）"),
    ("1thessalonians_5", "1thessalonians", 5, "amber", "watchful_morning_star", "Daybreak Over Watchful Hills (1 Thessalonians 5)", "警醒守望的破曉群山（帖撒羅尼迦前書 5）", "警醒守望的破晓群山（帖撒罗尼迦前书 5）"),
    ("2thessalonians_1", "2thessalonians", 1, "ember", "faithful_flame", "Steady Flame Amid Evening Clouds (2 Thessalonians 1)", "暮雲中堅定不熄的火光（帖撒羅尼迦後書 1）", "暮云中坚定不熄的火光（帖撒罗尼迦后书 1）"),
    ("2thessalonians_3", "2thessalonians", 3, "slate", "peaceful_courtyard", "Quiet Stone Cloister of Peace (2 Thessalonians 3)", "平安主同在的靜謐迴廊（帖撒羅尼迦後書 3）", "平安主同在的静谧回廊（帖撒罗尼迦后书 3）"),
    ("1timothy_1", "1timothy", 1, "gold", "ephesus_scroll", "Pastoral Scroll & Amber Lampstand (1 Timothy 1)", "牧養書卷與金黃燈光（提摩太前書 1）", "牧养书卷与金黄灯光（提摩太前书 1）"),
    ("1timothy_6", "1timothy", 6, "royal", "unapproachable_light", "Radiant Horizon of Eternal Light (1 Timothy 6)", "人不能靠近的光明穹頂（提摩太前書 6）", "人不能靠近的光明穹顶（提摩太前书 6）"),
    ("2timothy_1", "2timothy", 1, "ember", "kindled_ember", "Reignited Hearth Flame in Stone Chamber (2 Timothy 1)", "石室中再次挑旺的爐火（提摩太後書 1）", "石室中再次挑旺的炉火（提摩太后书 1）"),
    ("2timothy_4", "2timothy", 4, "terracotta", "autumn_finish_line", "Golden Crown & Sunset Journey's End (2 Timothy 4)", "公義冠冕與黃昏遠途（提摩太後書 4）", "公义冠冕与黄昏远途（提摩太后书 4）"),
    ("titus_1", "titus", 1, "ocean", "cretan_shores", "Rocky Cretan Coastline in Morning Haze (Titus 1)", "晨霧中的克里特海岸（提多書 1）", "晨雾中的克里特海岸（提多书 1）"),
    ("titus_3", "titus", 3, "sage", "washing_waters", "Clear Spring Flowing Through Olive Groves (Titus 3)", "流經橄欖林的清澈重洗泉源（提多書 3）", "流经橄榄林的清澈重洗泉源（提多书 3）"),
    ("philemon_1", "philemon", 1, "parchment", "brotherhood_letter", "Wax-Sealed Epistle on Carved Cedar (Philemon 1)", "雪松木桌上封蠟的代求書信（腓利門書 1）", "雪松木桌上封蜡的代求书信（腓利门书 1）"),
    ("hebrews_1", "hebrews", 1, "royal", "majesty_on_high", "Golden Rays Ascending Through Temple Vaults (Hebrews 1)", "至高榮耀穿透聖殿穹頂（希伯來書 1）", "至高荣耀穿透圣殿穹顶（希伯来书 1）"),
    ("hebrews_13", "hebrews", 13, "amber", "lasting_city_hills", "Warm Dawn Above the Lasting City (Hebrews 13)", "長存之城遠方的晨曦（希伯來書 13）", "长存之城远方的晨曦（希伯来书 13）"),
    ("james_1", "james", 1, "gold", "father_of_lights", "Unshifting Light Above Terraced Olive Hills (James 1)", "眾光之父照耀橄欖山坡（雅各書 1）", "众光之父照耀橄榄山坡（雅各书 1）"),
    ("james_5", "james", 5, "harvest", "early_autumn_rain", "Early Rain Over Terraced Vineyards (James 5)", "秋雨滋潤山地葡萄園（雅各書 5）", "秋雨滋润山地葡萄园（雅各书 5）"),
    ("1peter_1", "1peter", 1, "slate", "refined_gold_arch", "Stone Sanctuary & Living Hope Dawn (1 Peter 1)", "活潑盼望的石殿晨光（彼得前書 1）", "活泼盼望的石殿晨光（彼得前书 1）"),
    ("1peter_5", "1peter", 5, "sage", "shepherd_pastures", "Shepherd Hills at Quiet Twilight (1 Peter 5)", "黃昏時分的群羊牧場（彼得前書 5）", "黄昏时分的群羊牧场（彼得前书 5）"),
    ("2peter_1", "2peter", 1, "cosmos", "morning_star_sea", "Morning Star Rising Over Still Sea (2 Peter 1)", "靜海之上初升的晨星（彼得後書 1）", "静海之上初升的晨星（彼得后书 1）"),
    ("2peter_3", "2peter", 3, "gold", "new_heavens_dawn", "Luminous Horizon of New Heavens & Earth (2 Peter 3)", "新天新地的金色地平線（彼得後書 3）", "新天新地的金色地平线（彼得后书 3）"),
    ("1john_1", "1john", 1, "ember", "word_of_life_hearth", "Warm Light Banishing Shadows at Dusk (1 John 1)", "照亮幽暗的溫暖真光（約翰一書 1）", "照亮幽暗的温暖真光（约翰一书 1）"),
    ("1john_5", "1john", 5, "ocean", "water_and_light", "Clear Waters & Steadfast Rock (1 John 5)", "清泉活水與勝過世界的磐石（約翰一書 5）", "清泉活水与胜过世界的磐石（约翰一书 5）"),
    ("2john_1", "2john", 1, "rose", "truth_and_love", "Sunlit Courtyard Arch & Twin Olive Stems (2 John 1)", "真理與愛心的陽光石拱門（約翰二書 1）", "真理与爱心的阳光石拱门（约翰二书 1）"),
    ("3john_1", "3john", 1, "parchment", "hospitality_lantern", "Warm Threshold Lantern & Pilgrim Scroll (3 John 1)", "門廊暖燈與接待客旅的書信（約翰三書 1）", "门廊暖灯与接待客旅的书信（约翰三书 1）"),
    ("jude_1", "jude", 1, "royal", "doxology_stars", "Starlit Heights Above Eternal Mountains (Jude 1)", "永恆群山之上的頌讚星空（猶大書 1）", "永恒群山之上的颂赞星空（犹大书 1）"),
    ("revelation_1", "revelation", 1, "cosmos", "patmos_lampstands", "Patmos Sea & Seven Golden Lampstands (Revelation 1)", "拔摩海島與七個金燈臺（啟示錄 1）", "拔摩海岛与七个金灯台（启示录 1）"),
]

PALETTES: Dict[str, Dict[str, str]] = {
    "cosmos": {"bg1": "#151D2C", "bg2": "#28364E", "sky": "#415A77", "accent": "#E2BE6F", "soft": "#99B3D1", "ink": "#F4EDE1", "frame": "#C59F52"},
    "amber": {"bg1": "#362314", "bg2": "#6B4523", "sky": "#C68C4E", "accent": "#F3C97A", "soft": "#DFAC6B", "ink": "#FFF7E8", "frame": "#D8AA5C"},
    "gold": {"bg1": "#2E2414", "bg2": "#6A5024", "sky": "#C79E52", "accent": "#F7D98A", "soft": "#DEC07D", "ink": "#FFF9EC", "frame": "#D7B15D"},
    "desert": {"bg1": "#3A2618", "bg2": "#7E5132", "sky": "#C89163", "accent": "#F0C382", "soft": "#D9A978", "ink": "#FDF4E6", "frame": "#CA9B5B"},
    "slate": {"bg1": "#232930", "bg2": "#414C56", "sky": "#74828E", "accent": "#DFBA74", "soft": "#A8B6C0", "ink": "#F4F1EA", "frame": "#B59C6B"},
    "terracotta": {"bg1": "#361D17", "bg2": "#723D2E", "sky": "#BA7258", "accent": "#F0B977", "soft": "#D89677", "ink": "#FDF2EA", "frame": "#C88B59"},
    "ember": {"bg1": "#211512", "bg2": "#4D2B20", "sky": "#8C4C32", "accent": "#F2B65D", "soft": "#D18156", "ink": "#FBF0E4", "frame": "#CB924D"},
    "harvest": {"bg1": "#362814", "bg2": "#735424", "sky": "#C99A4E", "accent": "#F6D47D", "soft": "#DEBA6F", "ink": "#FFF7E5", "frame": "#D2A752"},
    "sage": {"bg1": "#1F2A22", "bg2": "#3E5241", "sky": "#6D856B", "accent": "#DFC27C", "soft": "#9CB398", "ink": "#F3F5EF", "frame": "#B4A36C"},
    "royal": {"bg1": "#1E182B", "bg2": "#392C4F", "sky": "#634E82", "accent": "#EAC674", "soft": "#B29DCE", "ink": "#F7F0EA", "frame": "#C6A155"},
    "parchment": {"bg1": "#2D231A", "bg2": "#594433", "sky": "#9E7E5F", "accent": "#EAC588", "soft": "#C9AD8B", "ink": "#FAF4E9", "frame": "#C19D64"},
    "rose": {"bg1": "#311C21", "bg2": "#653B44", "sky": "#A76C76", "accent": "#F0C48D", "soft": "#D198A0", "ink": "#FDF1F2", "frame": "#C99B6B"},
    "ocean": {"bg1": "#162632", "bg2": "#2B4A5E", "sky": "#4F7D96", "accent": "#E8C37A", "soft": "#8FB7C9", "ink": "#F2F7F9", "frame": "#B8A26A"},
}


def draw_scene(motif: str, p: Dict[str, str], seed: int) -> str:
    a, s, ink, sky = p["accent"], p["soft"], p["ink"], p["sky"]

    # Atmospheric subtle stars/motes + distant ridgeline common depth
    motes = "".join(
        f'<circle cx="{150 + ((seed * 67 + i * 151) % 980)}" cy="{100 + ((seed * 37 + i * 89) % 280)}" r="{1.2 + (i % 3) * 0.8:.1f}" fill="{ink}" opacity="{0.18 + (i % 4) * 0.12:.2f}"/>'
        for i in range(18)
    )
    far_hills = (
        f'<path d="M0 470 Q240 {395 + (seed % 30)} 510 445 T980 420 T1280 455 L1280 720 L0 720 Z" fill="{p["bg2"]}" opacity="0.65"/>'
        f'<path d="M0 530 Q330 {475 + (seed % 25)} 660 515 T1280 500 L1280 720 L0 720 Z" fill="{p["bg1"]}" opacity="0.88"/>'
    )

    if motif in ("jordan_dawn", "washing_waters", "water_and_light", "still_garden_peace", "aegean_beacon", "morning_star_sea"):
        sun = f'<circle cx="640" cy="300" r="145" fill="{a}" opacity="0.16"/><circle cx="640" cy="300" r="64" fill="{a}" opacity="0.72"/>'
        ripples = "".join(
            f'<path d="M{180 + i * 25} {495 + i * 28} Q640 {470 + i * 28} {1100 - i * 25} {495 + i * 28}" fill="none" stroke="{a if i % 2 == 0 else s}" stroke-width="{2.4 - i * 0.35:.1f}" opacity="{0.65 - i * 0.1:.2f}"/>'
            for i in range(5)
        )
        return motes + sun + far_hills + ripples

    if motif in ("empty_tomb_dawn", "open_door_arch", "corinth_colonnade", "peaceful_courtyard", "refined_gold_arch", "truth_and_love", "majesty_on_high"):
        rays = "".join(
            f'<polygon points="640,260 {420 + i * 110},640 {495 + i * 110},640" fill="{a}" opacity="0.08"/>'
            for i in range(4)
        )
        arch = (
            f'<path d="M460 590 L460 325 A180 180 0 0 1 820 325 L820 590" fill="none" stroke="{a}" stroke-width="5" opacity="0.85"/>'
            f'<path d="M495 590 L495 330 A145 145 0 0 1 785 330 L785 590" fill="{a}" opacity="0.12" stroke="{s}" stroke-width="1.8"/>'
            f'<circle cx="640" cy="295" r="52" fill="{a}" opacity="0.78"/>'
        )
        return motes + far_hills + rays + arch

    if motif in ("sanctuary_incense", "consolation_lamp", "ephesus_scroll", "kindled_ember", "word_of_life_hearth", "harbor_lantern", "patmos_lampstands", "hospitality_lantern"):
        if motif == "patmos_lampstands":
            lamps = "".join(
                f'<line x1="{640 + dx}" y1="315" x2="{640 + dx}" y2="475" stroke="{a}" stroke-width="4.5"/>'
                f'<ellipse cx="{640 + dx}" cy="292" rx="9" ry="16" fill="{a}"/>'
                f'<circle cx="{640 + dx}" cy="292" r="26" fill="{a}" opacity="0.16"/>'
                for dx in (-240, -160, -80, 0, 80, 160, 240)
            )
            stars = "".join(
                f'<circle cx="{520 + i * 40}" cy="{185 + (i % 2) * 24}" r="4.5" fill="{ink}" opacity="0.9"/>'
                for i in range(7)
            )
            return motes + far_hills + lamps + stars
        glow = f'<circle cx="640" cy="340" r="190" fill="{a}" opacity="0.15"/><circle cx="640" cy="340" r="105" fill="{a}" opacity="0.24"/>'
        lamp = (
            f'<path d="M575 495 L705 495 L685 462 L595 462 Z" fill="{a}" opacity="0.88"/>'
            f'<rect x="590" y="295" width="100" height="167" rx="8" fill="none" stroke="{a}" stroke-width="3.8"/>'
            f'<path d="M640 330 Q672 378 640 418 Q608 378 640 330 Z" fill="{a}"/>'
            f'<path d="M572 295 L708 295 L686 258 L594 258 Z" fill="{a}" opacity="0.85"/>'
            f'<circle cx="640" cy="236" r="16" fill="none" stroke="{a}" stroke-width="3"/>'
        )
        return motes + far_hills + glow + lamp

    if motif in ("roman_harbor_beacon", "watchtower_shield", "cretan_shores"):
        beam = f'<polygon points="640,245 1180,150 1180,380" fill="{a}" opacity="0.14"/><polygon points="640,245 100,180 100,360" fill="{a}" opacity="0.10"/>'
        tower = (
            f'<polygon points="595,515 612,265 668,265 685,515" fill="{s}" opacity="0.45" stroke="{a}" stroke-width="3"/>'
            f'<circle cx="640" cy="245" r="24" fill="{a}"/>'
            f'<circle cx="640" cy="245" r="70" fill="{a}" opacity="0.22"/>'
        )
        waves = f'<path d="M120 535 Q380 505 640 535 T1160 535" fill="none" stroke="{a}" stroke-width="2.5" opacity="0.7"/>'
        return motes + far_hills + beam + tower + waves

    if motif in ("scroll_dawn_window", "brotherhood_letter"):
        scroll = (
            f'<rect x="445" y="255" width="390" height="215" rx="14" fill="{sky}" opacity="0.3" stroke="{a}" stroke-width="3.5"/>'
            f'<circle cx="445" cy="362" r="24" fill="{a}" opacity="0.85"/>'
            f'<circle cx="835" cy="362" r="24" fill="{a}" opacity="0.85"/>'
            f'<circle cx="640" cy="405" r="22" fill="{p["frame"]}" opacity="0.95"/>'
        )
        lines = "".join(
            f'<line x1="505" y1="{300 + i * 26}" x2="775" y2="{300 + i * 26}" stroke="{ink}" stroke-width="2" opacity="0.55"/>'
            for i in range(4)
        )
        return motes + far_hills + scroll + lines

    if motif in ("golden_harvest_fields", "early_autumn_rain", "olive_fellowship", "shepherd_pastures"):
        sun = f'<circle cx="640" cy="270" r="95" fill="{a}" opacity="0.2"/><circle cx="640" cy="270" r="46" fill="{a}" opacity="0.78"/>'
        stems = "".join(
            f'<path d="M{380 + i * 52} 545 Q{395 + i * 52} 410 {375 + i * 52} 330" fill="none" stroke="{a}" stroke-width="3" opacity="0.8"/>'
            f'<ellipse cx="{375 + i * 52}" cy="322" rx="11" ry="22" fill="{a}" opacity="0.82"/>'
            for i in range(11)
        )
        return motes + sun + far_hills + stems

    # Luminous celestial horizons (Ascension, Ephesians, Colossians, 1 Tim 6, Hebrews 13, James 1, 2 Peter 3, Jude)
    halo = (
        f'<circle cx="640" cy="275" r="215" fill="none" stroke="{a}" stroke-width="1.5" opacity="0.35"/>'
        f'<circle cx="640" cy="275" r="145" fill="none" stroke="{s}" stroke-width="1.2" stroke-dasharray="7 7" opacity="0.55"/>'
        f'<circle cx="640" cy="275" r="78" fill="{a}" opacity="0.22"/>'
        f'<circle cx="640" cy="275" r="44" fill="{a}" opacity="0.86"/>'
    )
    rays = "".join(
        f'<line x1="640" y1="275" x2="{640 + dx}" y2="{275 + dy}" stroke="{a}" stroke-width="1.6" opacity="0.45"/>'
        for dx, dy in [(0, -170), (0, 170), (-170, 0), (170, 0), (-120, -120), (120, -120), (-120, 120), (120, 120)]
    )
    return motes + far_hills + rays + halo


def build_svg(key: str, book_slug: str, chapter: int, palette_key: str, motif: str, label: str) -> str:
    p = PALETTES[palette_key]
    seed = int(hashlib.md5(key.encode("utf-8")).hexdigest()[:8], 16)
    artwork = draw_scene(motif, p, seed)
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720" role="img" aria-label="{label}">'
        f'<defs>'
        f'<linearGradient id="bg" x1="0" y1="0" x2="0.8" y2="1">'
        f'<stop offset="0%" stop-color="{p["bg1"]}"/>'
        f'<stop offset="55%" stop-color="{p["bg2"]}"/>'
        f'<stop offset="100%" stop-color="{p["sky"]}"/>'
        f'</linearGradient>'
        f'<radialGradient id="glow" cx="50%" cy="42%" r="55%">'
        f'<stop offset="0%" stop-color="{p["accent"]}" stop-opacity="0.24"/>'
        f'<stop offset="100%" stop-color="{p["bg1"]}" stop-opacity="0"/>'
        f'</radialGradient>'
        f'</defs>'
        f'<rect width="1280" height="720" fill="url(#bg)"/>'
        f'<rect width="1280" height="720" fill="url(#glow)"/>'
        f'{artwork}'
        f'<rect x="30" y="30" width="1220" height="660" fill="none" stroke="{p["frame"]}" stroke-width="1.5" opacity="0.62"/>'
        f'<rect x="42" y="42" width="1196" height="636" fill="none" stroke="{p["frame"]}" stroke-width="0.8" opacity="0.38"/>'
        f'</svg>'
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for key, slug, ch, pal, motif, cap_en, _zh, _zhcn in NT_CHAPTER_PLATES:
        svg = build_svg(key, slug, ch, pal, motif, cap_en)
        (OUT_DIR / f"{key}.svg").write_text(svg, encoding="utf-8")

    manifest = {}
    if MANIFEST_PATH.exists():
        try:
            manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except Exception:
            manifest = {}

    # Add 6 new raster oil paintings + 44 custom NT chapter plates
    manifest["matthew_1"] = {
        "url": "/src/assets/images/matthew_nativity_dawn_1795889745940.jpg",
        "caption": "Classical Study — Star Over Bethlehem Before Dawn (Matthew 1)",
    }
    manifest["matthew_28"] = {
        "url": "/src/assets/images/matthew_galilee_sunrise_1795889746375.jpg",
        "caption": "Classical Study — Golden Sunrise Over the Sea of Galilee (Matthew 28)",
    }
    manifest["john_1"] = {
        "url": "/src/assets/images/john_light_scroll_1795889746186.jpg",
        "caption": "Classical Study — Light Breaking Over Ancient Scroll & Waters (John 1)",
    }
    manifest["john_21"] = {
        "url": "/src/assets/images/john_galilee_shore_1795889747939.jpg",
        "caption": "Classical Study — Fishing Boat & Hearth Embers at Dawn (John 21)",
    }
    manifest["romans_1"] = {
        "url": "/src/assets/images/romans_stone_epistle_1795889749141.jpg",
        "caption": "Classical Study — Sunlit Roman Colonnade & Sealed Epistle (Romans 1)",
    }
    manifest["revelation_22"] = {
        "url": "/src/assets/images/revelation_crystal_river_1795889747985.jpg",
        "caption": "Classical Study — Crystalline River & Fruit Trees in New Jerusalem (Revelation 22)",
    }

    for key, _slug, _ch, _pal, _motif, cap_en, _zh, _zhcn in NT_CHAPTER_PLATES:
        manifest[key] = {
            "url": f"/data/images/nt/{key}.svg",
            "caption": f"Classical Study — {cap_en}",
        }

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Generated {len(NT_CHAPTER_PLATES)} NT chapter SVG plates and updated manifest.json.")


if __name__ == "__main__":
    main()
