# Главная тема сериала — «Лента»

Ориентир по звучанию: эпическая «северная» оркестровая музыка в духе двух треков, которые нравятся автору («Winter Has Come» и «Tower of Joy»).
Берём из них **приёмы и инструменты**, а мелодию сочиняем свою. В промптах для генератора нельзя указывать имена композиторов, сериалов и треков: там описываем только жанр, инструменты и настроение.

## Что берём из референсов
| Приём | Как звучит у референсов | Как используем у нас |
|---|---|---|
| Соло-виолончель как «голос» героя | низкая, протяжная, с вибрато, ведёт мелодию | голос Каэла: тема «Ленты» в настоящем |
| Женский вокал без слов | эфирный, далёкий, как воспоминание | голос Лиры / памяти, только в моменты воспоминаний |
| Медленный старт с одного инструмента | тишина → одинокий голос/инструмент над гулом | каждая серия начинает тему почти с нуля |
| Постепенное наслоение | струнные → остинато → хор → большие барабаны | рост от личного к эпичному (клиффхэнгер) |
| Повторяющееся остинато струнных | короткая настойчивая фигура в низких струнных | «шаги» Каэла, решимость, путь к мести |
| Хор и низкие барабаны на кульминации | огромный, но мрачный звук | момент силы Каэла / открытия правды |
| Минор, медленный темп | траурно, торжественно, холодно | настоящее время, тёмная эра |
| Возврат к тишине в конце | после кульминации снова один инструмент | финальная надпись серии, недосказанность |

## Наш мотив (своя мелодия)
Пять нот в ре миноре: **ре – фа – ля – соль – ми**.
- Первые три ноты идут вверх: надежда, детская клятва.
- Две последние спускаются и не возвращаются к «ре»: вопрос без ответа.
- **Детство:** мотив завершается на «ре», тема звучит законченно и тепло (фортепиано, арфа).
- **Настоящее:** мотив обрывается на «ми» или на 3–4-й ноте, как стёртая память (соло-виолончель).
- **Финал сезона:** мотив впервые завершается полностью у оркестра и хора.

Ноты нужны для монтажа и ручной доработки. Генераторы музыки по нотам не работают, поэтому в промпте описываем характер мелодии.

## Промпты

### A. Полная главная тема (2–3 мин, для опенинга и тизеров)
- **Style:** `epic dark fantasy orchestral, cold northern atmosphere, solo cello melody with deep vibrato, wordless ethereal female vocal, slow build: starts with lone cello over low drone, then string ostinato, then male choir and huge low war drums, full orchestra climax, returns to solo cello at the end, D minor, 65 bpm, tragic, majestic, instrumental`
- **Exclude:** `pop, rock, guitar, electronic beat, synth lead, major key, cheerful`

### B. «Память» (вариант с вокалом, 1 мин)
- **Style:** `haunting cinematic lament, wordless distant female vocal, solo cello answer, soft string pad, light reverb like a memory, very slow 60 bpm, D minor, intimate and sad, instrumental`
- **Exclude:** `drums, choir, pop, lyrics`

### C. «Клятва» (детство, светлая версия, 45 сек)
- **Style:** `tender fantasy lullaby, solo piano and harp, gentle cello underneath, warm strings swell, simple five note melody that resolves, nostalgic sunset, 70 bpm, instrumental`
- **Exclude:** `drums, dark, choir`

### D. «Восхождение» (кульминация, клиффхэнгер, 40 сек)
- **Style:** `relentless low string ostinato, pounding war drums, dark male choir, brass swells, cello melody soaring above, rising tension into massive climax and abrupt cut, D minor, 80 bpm, instrumental`
- **Exclude:** `pop, guitar, major key`

## Версия 2: уходим от стереотипа
Промпт A звучит шаблонно: слова `epic`, `cinematic`, `orchestral`, `choir`, `war drums` дают генератору усреднённый «трейлерный» звук.
Что меняем:
- убираем общие жанровые слова и описываем конкретные, редкие инструменты;
- вместо большого оркестра — маленький состав, близкий звук, слышны дыхание и скрип смычка;
- идею сериала (память стирается) переводим в звук: мелодия «портится», как старая плёнка;
- кульминацию делаем через плотность и ритм, а не через громкость.

### E. «Стёртая лента» — память и разрушение
- **Style:** `intimate dark folk chamber piece, nyckelharpa and bowed cello duet, close-miked with breath and bow noise, detuned music box melody that slowly warps like old tape, sparse frame drum heartbeat, kulning herding call far away, cold, fragile, D minor, 62 bpm, instrumental`
- **Exclude:** `epic, trailer, orchestra, choir, pop, synth, big drums`

### F. «Древний род» — ритуал и кровь
- **Style:** `ritual nordic folk, hardanger fiddle drone, low male throat singing, bowed lyre, hand drum and stomping feet, wooden percussion, raw and earthy, hypnotic repeating pattern growing denser, minor mode, 74 bpm, instrumental`
- **Exclude:** `epic orchestra, cinematic, choir, pop, electronic`

### G. «Пепел и свет» — модерн-классика
- **Style:** `minimalist neoclassical, prepared piano with muted felt hammers, solo cello, long silences, granular reversed textures, sub bass pulse, distant bells, melancholic and restrained, builds through repetition not volume, 60 bpm, instrumental`
- **Exclude:** `epic, trailer, choir, drums, orchestra, pop`

Лучший результат может дать смесь: например, инструменты из E + приём «рост через повторение» из G.

## Версия 3: один инструмент
Только один инструмент: ни аккомпанемента, ни барабанов, ни хора. Обязательно писать `unaccompanied` и `solo`, а в Exclude перечислять всё остальное.

### H1. Соло-виолончель — голос Каэла
- **Style:** `unaccompanied solo cello, single instrument only, slow mournful melody in D minor, deep vibrato, audible bow and breath, close intimate recording in a stone hall with natural reverb, long pauses between phrases, 60 bpm, instrumental`

### H2. Соло-никельхарпа — память, старинная клятва
- **Style:** `unaccompanied solo nyckelharpa, single instrument only, haunting nordic folk melody, sympathetic strings ringing, fragile and ancient, close recording, slow free tempo, D minor, instrumental`

### H3. Соло-хардингфеле — северная тоска
- **Style:** `unaccompanied solo hardanger fiddle, single instrument only, drone strings, ornamented lonely folk melody, cold wind atmosphere, slow, D minor, raw and intimate, instrumental`

### H4. Соло-фортепиано — детство, Лира
- **Style:** `unaccompanied solo felt piano, single instrument only, soft muted hammers, simple fragile lullaby melody, audible pedal and room noise, long silences, 66 bpm, D minor, instrumental`

### H5. Соло-тагельхарпа — одиночество, пепел, пустая земля
Древняя скандинавская смычковая лира с конскими струнами. Сухой, хриплый, «ветреный» звук и постоянный гул открытой струны.
- **Style:** `unaccompanied solo tagelharpa, single instrument only, ancient scandinavian bowed lyre with horsehair strings, raw breathy tone, constant open string drone, slow lonely melody, cold wind in empty hills, intimate close recording, long silences, D minor, instrumental`

### H6. Тагельхарпа + тихий низкий гул — для сцен в сожжённой столице
- **Style:** `solo tagelharpa melody over a faint low drone, ancient nordic lament, dry horsehair bow noise, distant wind, sparse and desolate, ashen ruined kingdom, slow free tempo, D minor, instrumental`
- **Exclude:** `orchestra, choir, vocals, drums, synth lead, epic, cinematic, trailer`

**Exclude (для H1–H5):** `orchestra, strings section, choir, vocals, drums, percussion, synth, pad, bass, accompaniment, epic, cinematic, trailer`

## Как генерировать
1. Сделать 6–10 версий промпта **A** и выбрать ту, где мелодия виолончели запоминается.
2. Эту версию считать «эталоном». Версии B, C, D делать из неё через cover / remix, чтобы мелодия осталась той же.
3. Проверить на слух, что мелодия не повторяет мелодии референсов (авторские права).
