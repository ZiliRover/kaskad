# OpenRouter для Каскада — текст, анализ видео и звук

Срез на 8 декабря 2026 года. Проверены публичные каталоги OpenRouter, документация и текущий код Каскада. Для среза использованы GET-запросы без ключа. Доступ конкретного аккаунта, качество результатов и платное выполнение остались непроверенными. Суммы в USD по опубликованным тарифам.

## Режиссёр, агент и улучшение промпта

Режиссёр, агент графа и оценка изображений используют `anthropic/claude-sonnet-5`. Улучшение промпта и перевод используют `deepseek/deepseek-v4.1-flash`. Общий адаптер `text()` отправляет текст и при необходимости изображения в `POST /api/v1/chat/completions`. Режиссёр и агент разбирают JSON из текста и валидируют результат локально. [Режиссёр](../src/server/director.ts), [агент](../src/server/agent.ts), [оценка](../src/server/judge.ts), [улучшение промпта](../src/app/api/enhance/route.ts), [адаптер](../src/server/providers/openrouter.ts).

| Роль | Модель | Вход / выход за 1 млн текстовых токенов | Что проверить |
|---|---|---|---|
| Промпт и перевод | `deepseek/deepseek-v4.1-flash` | $0.0503 / $0.48 | Текущая модель. Хорошая базовая линия по цене. [Модель](https://openrouter.ai/deepseek/deepseek-v4.1-flash) |
| Альтернатива для промптов и простого планирования | `openai/gpt-6-luna` | $0.10 / $0.50 | Текст и изображения. Сравнить сохранение деталей русского промпта и соблюдение схемы. [Модель](https://openrouter.ai/openai/gpt-6-luna) |
| Режиссёр, агент, оценка кадров | `anthropic/claude-sonnet-5`, `anthropic/claude-sonnet-5.5` | $2 / $10 у обоих | Sonnet 5 подтверждён в каталоге. У Sonnet 5.5 тот же опубликованный тариф. Оба принимают изображения, видео отсутствует среди входных модальностей. [Sonnet 5](https://openrouter.ai/anthropic/claude-sonnet-5), [Sonnet 5.5](https://openrouter.ai/anthropic/claude-sonnet-5.5) |
| Анализ видео на модели из меню Каскада | `google/gemini-3.8-flash` | $0.825 / $4.125 в публичном API | Модель уже доступна в текстовой ноде. Каталог объявляет видео и аудио на входе. Нужен видеовход в адаптере. [Модель](https://openrouter.ai/google/gemini-3.8-flash), [каталог с видеовходом](https://openrouter.ai/api/v1/models?input_modalities=video), [модели Каскада](../src/lib/models/curation.ts) |
| Анализ видео, экономичный вариант | `google/gemini-3.1-flash-lite` | $0.25 / $1.50 | Входные модальности включают изображения, аудио и видео. В каталоге также есть более свежий `google/gemini-3.5-flash-lite` за $0.30 / $2.50. [3.1](https://openrouter.ai/google/gemini-3.1-flash-lite), [3.5](https://openrouter.ai/google/gemini-3.5-flash-lite) |
| Анализ видео, основной кандидат для сравнения | `google/gemini-4-hydrogen` | $1.50 / $7.50 | Вход включает видео и аудио, каталог декларирует структурированный ответ. [Модель](https://openrouter.ai/google/gemini-4-hydrogen) |
| Анализ видео, дешёвый кандидат для сравнения | `xiaomi/mimo-v2.6-flash` | $0.14 / $0.28 в публичном API | Вход включает видео и аудио. Фактический тариф и приём ссылок зависят от маршрута. [Модель](https://openrouter.ai/xiaomi/mimo-v2.6-flash), [провайдеры](https://openrouter.ai/api/v1/models/xiaomi/mimo-v2.6-flash/endpoints) |

Для режиссёра, агента и оценщика полезно передавать `response_format.type: "json_schema"`, `strict: true` и `provider.require_parameters: true` на поддерживающих маршрутах. Локальная проверка остаётся нужна для допустимости ID моделей, параметров и портов графа. Поля и типы должны соответствовать схеме выбранного провайдера. [Структурированные ответы](https://openrouter.ai/docs/guides/features/structured-outputs), [маршрутизация](https://openrouter.ai/docs/guides/routing/provider-selection).

## Оценка видео

«Лучший вариант» сейчас сравнивает изображения; `TextRequest` принимает только `images`. Для оценки движения, последовательности сцен или звука можно добавить настоящий видеовход: Chat Completions принимает часть `video_url`, Responses принимает `input_video`. Поддержка внешних URL зависит от модели и провайдера. Для коротких файлов руководство показывает MP4 как base64 data URL. Для больших файлов нужны подходящий маршрут, URL или ограничение размера, частоты кадров и длительности. Gemini предлагает опциональные режимы `static` и `agentic` на поддерживающих маршрутах. [Код оценщика](../src/server/judge.ts), [тип запроса](../src/server/providers/types.ts), [руководство по видеовходу](https://openrouter.ai/docs/guides/overview/multimodal/videos), [каталог моделей с видеовходом](https://openrouter.ai/api/v1/models?input_modalities=video).

Практический первый шаг — оценивать короткие ролики по такому же контракту, как изображения, с рейтингом по критериям и отметками времени для дефектов. Извлечение кадров через FFmpeg даёт дешёвый способ сравнить композицию и визуальную целостность через существующий интерфейс. Для проверки движения и синхронизации звука нужен видеовход. Стоимость сравнения следует измерять по `usage.cost` на реальных коротких роликах, поскольку таблица показывает тарифы за токены, а не цену за ролик.

## Озвучка и субтитры

Типизированные публичные каталоги на момент запроса вернули 46 моделей синтеза и 36 моделей распознавания. Они описывают входы, голоса, форматы и функции отдельных маршрутов. Общий `/models` возвращает цены, но его фильтры по модальностям дали 49 и 37 записей соответственно. Для вывода доступных параметров следует брать специализированные каталоги, а для тарификации сверять единицы с карточками и данными провайдеров. Сейчас синхронизация Каскада обновляет видео, изображения и выбранные текстовые модели, а аудиомодели заданы в реестре вручную. [TTS-каталог](https://openrouter.ai/api/v1/audio/speech/models), [STT-каталог](https://openrouter.ai/api/v1/audio/transcriptions/models), [каталог и фильтры](https://openrouter.ai/docs/api_reference/models), [синхронизация](../scripts/sync-models.ts), [реестр](../src/lib/models/registry.ts).

| Сценарий | Кандидат и тариф | Совместимость с Каскадом |
|---|---|---|
| Русская озвучка | `minimax/speech-2.8-turbo`, $60/млн символов. `x-ai/grok-voice-tts-1.0`, $15/млн символов | Оба уже подключены. MiniMax описывает поддержку произвольных ID голосов, но ни одного из восьми захардкоженных `Russian_…` нет среди 45 опубликованных пресетов. Это расхождение в метаданных, пригодность этих ID требует живой проверки. [MiniMax](https://openrouter.ai/api/v1/audio/speech/models/minimax/speech-2.8-turbo), [Grok Voice](https://openrouter.ai/x-ai/grok-voice-tts-1.0) |
| Голос по образцу | `fish-audio/s2.1-pro`, $15/млн символов | Уже подключён через `input_references`. При расширении сверять требования отдельного провайдера к голосу, длительности и формату клипа. [Модель](https://openrouter.ai/fish-audio/s2.1-pro), [озвучка по образцу](https://openrouter.ai/docs/guides/overview/multimodal/tts#voice-cloning) |
| Альтернативная озвучка | `google/gemini-3.8-flash-lite-tts`, $0.50/млн входных и $6/млн выходных токенов | Публичный каталог объявляет PCM и WAV. Текущий `speechCall()` требует MP3 и сохраняет ответ как `audio/mpeg`. Для подключения выбирать объявленный формат и сохранять фактический MIME. [Цена](https://openrouter.ai/google/gemini-3.8-flash-lite-tts), [форматы](https://openrouter.ai/api/v1/audio/speech/models/google/gemini-3.8-flash-lite-tts) |
| Субтитры с таймингами | `openai/whisper-large-v3`, от $0.0000075/с ($0.00045/мин) по публичному API | Уже используется. При сравнении маршрутов учитывать цену каждого провайдера. [Модель и маршруты](https://openrouter.ai/openai/whisper-large-v3) |
| Субтитры с терминами или разметкой говорящих | `mistralai/voxtral-mini-transcribe-3-0`, около $0.0035/мин. `elevenlabs/scribe-v2`, от ~$0.0037/мин | Оба объявляют тайминги по словам, сегментам и `keyterms`. Scribe v2 также объявляет `diarize`. [Voxtral](https://openrouter.ai/mistralai/voxtral-mini-transcribe-3-0), [Scribe](https://openrouter.ai/elevenlabs/scribe-v2), [каталог](https://openrouter.ai/api/v1/audio/transcriptions/models) |

Синтез через `POST /api/v1/audio/speech` по умолчанию отдаёт байты. Функции некоторых маршрутов переключают ответ на JSON с таймингами, подписанной ссылкой или дорожками, либо на SSE. Распознавание через `POST /api/v1/audio/transcriptions` принимает JSON с аудио, multipart или ссылку на поддерживающих моделях. Для существующих субтитров нужен `verbose_json` с отметками `word`. Ответ STT содержит `usage.cost`. [Синтез](https://openrouter.ai/docs/guides/overview/multimodal/tts), [распознавание](https://openrouter.ai/docs/guides/overview/multimodal/stt).

Для моделей с переменным тарифом стоит сохранять заголовок `X-Generation-Id` и проверить сверку списаний через `GET /api/v1/generation?id=…`. Сейчас при синтезе адаптер возвращает `costUsd: null`, поэтому расчёт опирается на смету, а не на фактическое списание. [Заголовки TTS](https://openrouter.ai/docs/guides/overview/multimodal/tts#response-format), [метаданные генерации](https://openrouter.ai/docs/api/api-reference/generations/get-generation), [адаптер](../src/server/providers/openrouter.ts).

## Музыка, шумы и звук по видео

- **Музыка.** Lyria 3 Clip Preview даёт 30-секундный трек за $0.04, Lyria 3 Pro Preview — полную композицию за $0.08. Вход — текст или изображение, выход — стерео 48 кГц. Каскад уже посылает текст через `POST /api/v1/chat/completions` с `modalities: ["text", "audio"]` и `stream: true`, собирает `delta.audio.data` из SSE и сохраняет WAV. Отдельная цена за песню существенна, потому что общий JSON-каталог показывает нули в `pricing.prompt` и `pricing.completion`. [Lyria Clip](https://openrouter.ai/google/lyria-3-clip-preview), [Lyria Pro](https://openrouter.ai/google/lyria-3-pro-preview), [аудиовыход](https://openrouter.ai/docs/guides/overview/multimodal/audio), [каталог](https://openrouter.ai/api/v1/models?output_modalities=audio).
- **Звуковые эффекты и фон по тексту.** `bytedance-seed/seed-audio-1-0` принимает описание эффекта в `input` через `/audio/speech` и поддерживает до 120 с выхода. `bytedance-seed/seed-audio-1-5` добавляет совместную генерацию речи, эффектов и фоновой музыки и выдаёт до шести минут. Базовый тариф обеих моделей $0.0025/с результата, например $0.025 за 10 с. Для эффектов записанное в коде предположение «цена известна по числу символов» надо заменить расчётом по длительности и сверкой затрат. [Seed Audio 1.0](https://openrouter.ai/bytedance-seed/seed-audio-1-0), [Seed Audio 1.5](https://openrouter.ai/bytedance-seed/seed-audio-1-5), [ценообразование](https://openrouter.ai/docs/guides/overview/multimodal/tts#pricing).
- **Звук, привязанный к видео.** Seed Audio 1.5 принимает один видеореференс в `input_references` по общедоступной HTTP(S)-ссылке и генерирует дорожку длиной с ролик. Провайдер загружает файл сам. Base64 для этого режима отклоняется. У Каскада уже есть подписанные ссылки при настроенном публичном `PUBLIC_BASE_URL`. Тариф $0.015/с результата, или $0.15 за 10 с. OpenRouter предварительно проверяет наличие до $5.40 на максимальные 360 с этого режима. Для локального Desktop без доступного извне URL остаётся генерация звука по тексту с последующим наложением. [Видеореференсы](https://openrouter.ai/docs/guides/overview/multimodal/tts#video-references), [тариф](https://openrouter.ai/docs/guides/overview/multimodal/tts#pricing), [подписанные ссылки Каскада](../src/server/storage.ts).
- **Разделение дорожек.** Seed Audio 1.5 принимает существующий WAV/MP3 и с `separate_tracks: true` возвращает JSON с голосом, музыкой и эффектами. Оплата по суммарной длительности выходных дорожек. Для интеграции потребуется обработка нескольких файлов и дополнительных типов результата. [Разделение дорожек](https://openrouter.ai/docs/guides/overview/multimodal/tts#track-separation).

## Дополнение по свежему Qwen

**Qwen-Audio-3.1-TTS Next** появился 7 декабря. Голос и манеру речи можно описывать в текстовом входе, MP3 поддерживается. Указаны $0.93/млн входных текстовых и $1.87/млн выходных аудиотокенов. Это кандидат на отдельный эксперимент для озвучки по описанию, поскольку Kaskad сейчас считает цену за символ и использует набор предустановленных голосов. [Qwen-Audio-3.1-TTS Next](https://openrouter.ai/qwen/qwen-audio-3.1-tts-next)

## Полный срез озвучки

39 из 46 моделей объявляют MP3 на уровне модели. Форматы и входы дают первичный фильтр. Наличие голоса, язык и сценарии с JSON нужно проверять отдельно для выбранного маршрута. [Каталог TTS](https://openrouter.ai/api/v1/audio/speech/models)

| Модель | Форматы | Входы |
|---|---|---|
| [assemblyai/assemblyai-tts-1](https://openrouter.ai/assemblyai/assemblyai-tts-1) | mp3, pcm | text |
| [assemblyai/assemblyai-tts-1-1](https://openrouter.ai/assemblyai/assemblyai-tts-1-1) | mp3, pcm | text |
| [bytedance-seed/seed-audio-1-0](https://openrouter.ai/bytedance-seed/seed-audio-1-0) | mp3, pcm | text, audio, image |
| [bytedance-seed/seed-audio-1-5](https://openrouter.ai/bytedance-seed/seed-audio-1-5) | mp3, pcm | text, audio, image, video |
| [bytedance-seed/seed-tts-3-0](https://openrouter.ai/bytedance-seed/seed-tts-3-0) | mp3, pcm, wav | text |
| [canopylabs/orpheus-3b-0.1-ft](https://openrouter.ai/canopylabs/orpheus-3b-0.1-ft) | mp3, pcm | text |
| [deepgram/aura-2](https://openrouter.ai/deepgram/aura-2) | mp3, pcm | text |
| [deepgram/flux-tts](https://openrouter.ai/deepgram/flux-tts) | mp3, pcm | text |
| [elevenlabs/eleven-flash-v2](https://openrouter.ai/elevenlabs/eleven-flash-v2) | mp3, pcm | text |
| [elevenlabs/eleven-flash-v2.5](https://openrouter.ai/elevenlabs/eleven-flash-v2.5) | mp3, pcm | text |
| [elevenlabs/eleven-multilingual-v2](https://openrouter.ai/elevenlabs/eleven-multilingual-v2) | mp3, pcm | text |
| [elevenlabs/eleven-turbo-v2](https://openrouter.ai/elevenlabs/eleven-turbo-v2) | mp3, pcm | text |
| [elevenlabs/eleven-turbo-v2.5](https://openrouter.ai/elevenlabs/eleven-turbo-v2.5) | mp3, pcm | text |
| [elevenlabs/eleven-v3](https://openrouter.ai/elevenlabs/eleven-v3) | mp3, pcm | text |
| [elevenlabs/eleven-v3-conversational](https://openrouter.ai/elevenlabs/eleven-v3-conversational) | mp3, pcm | text |
| [elevenlabs/eleven-v4](https://openrouter.ai/elevenlabs/eleven-v4) | mp3, pcm | text |
| [elevenlabs/eleven-v4-turbo](https://openrouter.ai/elevenlabs/eleven-v4-turbo) | mp3, pcm | text |
| [fish-audio/drama-3](https://openrouter.ai/fish-audio/drama-3) | mp3, pcm | text, audio |
| [fish-audio/s1](https://openrouter.ai/fish-audio/s1) | mp3, pcm | text, audio |
| [fish-audio/s2-pro](https://openrouter.ai/fish-audio/s2-pro) | mp3, pcm | text, audio |
| [fish-audio/s2.1-pro](https://openrouter.ai/fish-audio/s2.1-pro) | mp3, pcm | text, audio |
| [google/gemini-2.5-flash-tts](https://openrouter.ai/google/gemini-2.5-flash-tts) | pcm, wav | text |
| [google/gemini-2.5-pro-tts](https://openrouter.ai/google/gemini-2.5-pro-tts) | pcm, wav | text |
| [google/gemini-3.1-flash-tts-preview](https://openrouter.ai/google/gemini-3.1-flash-tts-preview) | pcm, wav | text |
| [google/gemini-3.8-flash-lite-tts](https://openrouter.ai/google/gemini-3.8-flash-lite-tts) | pcm, wav | text |
| [google/gemini-3.8-flash-tts](https://openrouter.ai/google/gemini-3.8-flash-tts) | pcm, wav | text |
| [hexgrad/kokoro-82m](https://openrouter.ai/hexgrad/kokoro-82m) | mp3, pcm | text |
| [heygen/heygen-voice-1](https://openrouter.ai/heygen/heygen-voice-1) | pcm | text, audio, image |
| [heygen/heygen-voice-1-turbo](https://openrouter.ai/heygen/heygen-voice-1-turbo) | pcm | text, audio, image |
| [microsoft/mai-voice-2](https://openrouter.ai/microsoft/mai-voice-2) | mp3, pcm | text |
| [microsoft/mai-voice-2-flash](https://openrouter.ai/microsoft/mai-voice-2-flash) | mp3, pcm | text |
| [microsoft/mai-voice-2.1](https://openrouter.ai/microsoft/mai-voice-2.1) | mp3, pcm | text |
| [microsoft/mai-voice-2.1-flash](https://openrouter.ai/microsoft/mai-voice-2.1-flash) | mp3, pcm | text |
| [minimax/speech-2.8-hd](https://openrouter.ai/minimax/speech-2.8-hd) | mp3, pcm | text |
| [minimax/speech-2.8-turbo](https://openrouter.ai/minimax/speech-2.8-turbo) | mp3, pcm | text |
| [mistralai/voxtral-mini-tts-2603](https://openrouter.ai/mistralai/voxtral-mini-tts-2603) | mp3, pcm | text |
| [mistralai/voxtral-mini-tts-3-0](https://openrouter.ai/mistralai/voxtral-mini-tts-3-0) | mp3, pcm | text |
| [qwen/qwen-audio-3.0-tts-flash](https://openrouter.ai/qwen/qwen-audio-3.0-tts-flash) | mp3, pcm | text |
| [qwen/qwen-audio-3.0-tts-plus](https://openrouter.ai/qwen/qwen-audio-3.0-tts-plus) | mp3, pcm | text |
| [qwen/qwen-audio-3.1-tts-flash](https://openrouter.ai/qwen/qwen-audio-3.1-tts-flash) | mp3, pcm | text |
| [qwen/qwen-audio-3.1-tts-next](https://openrouter.ai/qwen/qwen-audio-3.1-tts-next) | mp3, pcm, wav | text |
| [qwen/qwen-audio-3.1-tts-plus](https://openrouter.ai/qwen/qwen-audio-3.1-tts-plus) | mp3, pcm | text |
| [qwen/qwen3-tts-1.7b](https://openrouter.ai/qwen/qwen3-tts-1.7b) | mp3, pcm | text |
| [sesame/csm-1b](https://openrouter.ai/sesame/csm-1b) | mp3, pcm | text |
| [speechify/simba-3.5](https://openrouter.ai/speechify/simba-3.5) | mp3, pcm | text |
| [x-ai/grok-voice-tts-1.0](https://openrouter.ai/x-ai/grok-voice-tts-1.0) | mp3, pcm | text |

## Полный срез распознавания

22 из 36 моделей одновременно объявляют формат verbose_json и тайминги по словам, как нужно текущим субтитрам. Это фильтр по каталогу. Совместимость с Kaskad также требует проверить формат аудиовхода и фактическую структуру ответа. [Каталог STT](https://openrouter.ai/api/v1/audio/transcriptions/models)

| Модель | Форматы | Тайминг | Говорящие |
|---|---|---|---|
| [assemblyai/universal-3-5-pro](https://openrouter.ai/assemblyai/universal-3-5-pro) | json, verbose_json | word, segment | — |
| [assemblyai/universal-3-6-pro](https://openrouter.ai/assemblyai/universal-3-6-pro) | json, verbose_json | word, segment | — |
| [cohere/transcribe-2](https://openrouter.ai/cohere/transcribe-2) | json, verbose_json | word, segment | — |
| [cohere/transcribe-2-nano](https://openrouter.ai/cohere/transcribe-2-nano) | json, verbose_json | word, segment | — |
| [deepgram/nova-3](https://openrouter.ai/deepgram/nova-3) | json, verbose_json | — | Да |
| [elevenlabs/scribe-v2](https://openrouter.ai/elevenlabs/scribe-v2) | json, verbose_json | word, segment | Да |
| [elevenlabs/scribe-v2-medical](https://openrouter.ai/elevenlabs/scribe-v2-medical) | json, verbose_json | word, segment | Да |
| [fish-audio/transcribe-1](https://openrouter.ai/fish-audio/transcribe-1) | json, verbose_json | — | — |
| [fish-audio/transcribe-1-pro](https://openrouter.ai/fish-audio/transcribe-1-pro) | json, verbose_json | — | — |
| [google/chirp-3](https://openrouter.ai/google/chirp-3) | json | — | — |
| [google/gemini-3.5-transcribe](https://openrouter.ai/google/gemini-3.5-transcribe) | json, verbose_json | — | — |
| [meta/muse-voice-transcribe-1.0](https://openrouter.ai/meta/muse-voice-transcribe-1.0) | json | — | — |
| [microsoft/azure-llm-speech](https://openrouter.ai/microsoft/azure-llm-speech) | json, verbose_json | word, segment | Да |
| [microsoft/mai-transcribe-1.5](https://openrouter.ai/microsoft/mai-transcribe-1.5) | json | — | — |
| [microsoft/mai-transcribe-2](https://openrouter.ai/microsoft/mai-transcribe-2) | json, verbose_json | word, segment | Да |
| [microsoft/mai-transcribe-2.5](https://openrouter.ai/microsoft/mai-transcribe-2.5) | json, verbose_json | word, segment | Да |
| [mistralai/voxtral-mini-3b-2507](https://openrouter.ai/mistralai/voxtral-mini-3b-2507) | json | — | — |
| [mistralai/voxtral-mini-transcribe](https://openrouter.ai/mistralai/voxtral-mini-transcribe) | json, verbose_json | word, segment | — |
| [mistralai/voxtral-mini-transcribe-3-0](https://openrouter.ai/mistralai/voxtral-mini-transcribe-3-0) | json, verbose_json | word, segment | — |
| [mistralai/voxtral-small-24b-2507-stt](https://openrouter.ai/mistralai/voxtral-small-24b-2507-stt) | json | — | — |
| [mistralai/voxtral-small-transcribe-3-0](https://openrouter.ai/mistralai/voxtral-small-transcribe-3-0) | json, verbose_json | word, segment | — |
| [moondream/parakeet-ultra](https://openrouter.ai/moondream/parakeet-ultra) | json, verbose_json | word, segment | — |
| [nvidia/nemotron-3.5-asr-streaming-multilingual-0.6b](https://openrouter.ai/nvidia/nemotron-3.5-asr-streaming-multilingual-0.6b) | json, verbose_json | word, segment | — |
| [nvidia/nemotron-3.5-transcribe](https://openrouter.ai/nvidia/nemotron-3.5-transcribe) | json, verbose_json | word, segment | Да |
| [nvidia/parakeet-tdt-0.6b-v3](https://openrouter.ai/nvidia/parakeet-tdt-0.6b-v3) | json, verbose_json | word, segment | — |
| [openai/gpt-4o-mini-transcribe](https://openrouter.ai/openai/gpt-4o-mini-transcribe) | json | — | — |
| [openai/gpt-4o-transcribe](https://openrouter.ai/openai/gpt-4o-transcribe) | json | — | — |
| [openai/gpt-transcribe](https://openrouter.ai/openai/gpt-transcribe) | json | — | — |
| [openai/whisper-1](https://openrouter.ai/openai/whisper-1) | json, verbose_json | word, segment | — |
| [openai/whisper-large-v3](https://openrouter.ai/openai/whisper-large-v3) | json, verbose_json | word, segment | — |
| [openai/whisper-large-v3-turbo](https://openrouter.ai/openai/whisper-large-v3-turbo) | json, verbose_json | word, segment | — |
| [qwen/qwen-audio-3.1-asr-flash](https://openrouter.ai/qwen/qwen-audio-3.1-asr-flash) | json | — | — |
| [qwen/qwen-audio-3.1-asr-flash-filetrans](https://openrouter.ai/qwen/qwen-audio-3.1-asr-flash-filetrans) | json | — | — |
| [qwen/qwen3-asr-0.6b](https://openrouter.ai/qwen/qwen3-asr-0.6b) | json, verbose_json | word, segment | — |
| [qwen/qwen3-asr-1.7b](https://openrouter.ai/qwen/qwen3-asr-1.7b) | json, verbose_json | word, segment | — |
| [x-ai/grok-stt-2.0](https://openrouter.ai/x-ai/grok-stt-2.0) | json, verbose_json | word, segment | — |
