# Грустная кельтская музыка

## Где в сериале
Тема Лиры и детства: скамейка на скале, ветер, море внизу, клятва. Кельтский звук тёплый, но печальный: это мир, который был до тьмы и который потерян.

## Инструменты
- **Ирландская волынка** (`uilleann pipes`) — мягкая, плачущая, с гулом; самый «тоскующий» кельтский инструмент.
- **Низкий вистл** (`low whistle`) — низкая дудочка, воздушная, как ветер над скалой.
- **Кельтская арфа** (`celtic harp`) — переборы, свет детства.
- **Скрипка в стиле slow air** (`fiddle slow air`) — медленная свободная мелодия без ритма.
- **Боуран** (`bodhrán`) — рамочный барабан; тихо, как сердцебиение, или вовсе без него.
- **Голос шан-нос** (`sean-nós`) — старинное ирландское пение без сопровождения; у нас — женский голос без слов.

## Промпты

### C1. «Скамейка на скале» — главная кельтская тема
- **Style:** `sad celtic slow air, uilleann pipes melody, gentle celtic harp arpeggios, soft low drone, sea wind and distant waves, nostalgic and heartbreaking, free tempo, D dorian, instrumental`
- **Exclude:** `epic, cinematic, trailer, pop, rock, electronic, drums, upbeat, jig, reel`

### C2. Соло-вистл — одиночество
- **Style:** `unaccompanied solo low whistle, single instrument only, breathy mournful irish lament, ornamented slow melody, open misty hills, long pauses, intimate recording, D minor, instrumental`
- **Exclude:** `orchestra, choir, vocals, drums, harp, guitar, synth, pad, accompaniment, epic, cinematic`

### C3. Голос без слов — память о Лире
- **Style:** `unaccompanied sean-nos style female vocal, wordless haunting lament, ornamented old irish singing, stone cottage reverb, fragile and lonely, free tempo, D dorian`
- **Exclude:** `lyrics, instruments, choir, drums, pop, harmony`

### C4. Арфа + скрипка — тёплое воспоминание, которое уходит
- **Style:** `celtic harp and solo fiddle duet, slow air, tender and bittersweet, melody slowly fading and becoming sparse, quiet soft bodhran heartbeat at the end, warm sunset turning cold, D dorian, 66 bpm, instrumental`
- **Exclude:** `epic, cinematic, pop, upbeat, jig, reel, electronic`

### C5. Детское пение без слов — клятва маленькой Лиры
- **Style:** `sad celtic lullaby, solo child voice singing softly, wordless long sustained notes, pure innocent tone, gentle celtic harp and distant low whistle, slow drawn-out melody, sea wind, stone chapel reverb, heartbreaking and lonely, free tempo, D dorian`
- **Exclude:** `adult vocals, choir, drums, pop, upbeat, jig, reel, electronic, epic, cinematic`

### C6. Детская песня со словами — «Я всегда держу слово»
- **Style:** `sad celtic lullaby, solo child voice, slow drawn-out singing, long held notes, celtic harp and soft uilleann pipes, sparse and intimate, nostalgic and sorrowful, D dorian, 60 bpm`
- **Exclude:** `adult vocals, choir, drums, pop, upbeat, jig, reel, rap, electronic, epic`
- **Lyrics:**
  ```
  [Intro]
  (humming) Mmm... mmm...

  [Verse]
  Blue ribbon in my hair,
  Tied by a boy who said he'd care.
  If the dark should take his name,
  I will call him back again.

  [Chorus]
  Oh-oh... I keep my word,
  Oh-oh... I keep my word.
  Wait for me by the sea,
  Remember me...

  [Outro]
  (humming, fading) Mmm... mmm...
  ```

### C7. Детский голос + тагельхарпа — контраст: невинность и пепел
- **Style:** `wordless solo child voice, slow sorrowful drawn-out notes, answered by a raw ancient bowed lyre with horsehair strings, faint low drone, cold wind, empty ruins, haunting memory, free tempo, D minor`
- **Exclude:** `adult vocals, choir, drums, pop, upbeat, electronic, epic, cinematic`

## Совет
Кельтские генерации часто уходят в весёлую танцевальную музыку (джиги, рилы) — поэтому `jig, reel, upbeat` всегда в Exclude.
Лад `D dorian` — чуть светлее минора: печаль с надеждой, как раз для Лиры.

## Колыбельная — нежный женский голос

### L1. Колыбельная без слов — успокоение
- **Style:** `dark fantasy medieval lullaby, gentle soft female voice humming and singing wordless, warm and soothing, slow rocking 6/8 rhythm, celtic harp and quiet low whistle, candlelight intimacy, tender and calm, 58 bpm, D dorian`
- **Exclude:** `drums, choir, pop, upbeat, epic, cinematic, electronic, harsh, belting`

### L2. Колыбельная со словами — Лира поёт спящему Каэлу
- **Style:** `dark fantasy medieval lullaby, soft breathy female voice, close and intimate, celtic harp and gentle strings, slow rocking 6/8, soothing and tender with a hint of sadness, D dorian, 58 bpm`
- **Exclude:** `drums, choir, pop, upbeat, epic, rap, electronic, belting`
- **Lyrics:**
  ```
  [Verse]
  Sleep now, the fire is low,
  The wind has nowhere left to go.
  Close your eyes, the night is long,
  I'll keep you safe inside this song.

  [Chorus]
  Hush... hush... my love,
  The stars are watching from above.
  If you forget, I will remember,
  Sleep now... sleep now...

  [Outro]
  (soft humming, fading)
  ```

### L3. Колыбельная a cappella — только голос, без инструментов
- **Style:** `a cappella, solo female voice only, no instruments, gentle soft lullaby, humming and wordless singing, whisper-soft and soothing, slow rocking, intimate close recording, small room natural reverb, tender and calm`
- **Exclude:** `instruments, harp, piano, guitar, strings, flute, whistle, drums, percussion, pad, synth, drone, bass, choir, backing vocals, orchestra, beat`
- **Lyrics** (теги в квадратных скобках помогают удержать a cappella):
  ```
  [A cappella]
  [Solo female voice, no instruments]

  [Verse]
  Mmm... mmm... ah...
  Sleep now... sleep now...

  [Chorus]
  Hush... hush... my love,
  If you forget, I will remember.
  Hush... hush...

  [Outro]
  [Soft humming, fading]
  Mmm...
  ```

Если генератор всё равно добавляет музыку: убрать из Style все жанровые слова (`celtic`, `fantasy`, `lullaby` тянут за собой арфу) и оставить только описание голоса; повторить `a cappella` в начале Style и в первой строке текста.
