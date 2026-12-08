# Kaskad и OpenRouter · 8 декабря 2026

## Проверка проекта

Проверил локальную ветку `prod-robokassa` на `0e11b7d`. Она совпадает с одноимённой веткой на GitHub. Основная публичная ветка `main` указывает на `ceeb63c`. В рабочей копии до начала аудита были правки обработки ошибок в `src/server/providers/openrouter.ts`. [Репозиторий](https://github.com/ZiliRover/kaskad)

Kaskad уже умеет собирать графы из генераторов изображений, видео, текста и звука. Палитру и порты формирует `src/lib/models/registry.ts` из снимка `catalog.json` и ручных правил `curation.ts`. `src/lib/graph/plan.ts` проверяет граф. Стоимость из `pricing.ts` резервируется при запуске. Воркер запрашивает OpenRouter, сохраняет результат и при наличии берёт фактическую стоимость из ответа. Для озвучки по байтовому ответу сейчас используется локальная оценка. Сборка ролика, кадрирование, титры, наложение звука и извлечение кадров уже работают как отдельные ноды.

Каталог Kaskad от **25 сентября 2026** содержит **28 видео, 53 изображения, 3 текста**. Публичный OpenRouter вернул **32 видео**, **67 моделей выделенного Image API** и **470 записей общего каталога**. Проверил тарифы и возможности всех 67 Image API моделей по endpoint-метаданным. В общем каталоге с фильтром на выход `image` нашлось 77 записей, из них 67 совпадают с выделенным каталогом, остальные 7 batch-вариантов и 3 автороутера. Для интерактивных нод с выбранной моделью основным источником остаётся выделенный API. [Video API](https://openrouter.ai/api/v1/videos/models) · [Image API](https://openrouter.ai/api/v1/images/models) · [Общий каталог](https://openrouter.ai/api/v1/models) · [Фильтр на изображения](https://openrouter.ai/api/v1/models?output_modalities=image)

## Видео

### Что вынести в быстрый выбор

Суммы ниже в USD за выход, по базовым тарифам API на дату снимка. Видео- и аудиовходы, скидки маршрута и режимы могут изменить сумму.

| Сценарий | Модель | Пример цены | Что получит Kaskad |
|---|---|---:|---|
| Основное видео из фото товара | [HappyWan](https://openrouter.ai/alibaba/happywan) | $0.25 / $0.50 / $1.00 за 5 с, 480p / 720p / 1080p | 2–45 с, вертикаль, первый и последний кадр, звук. В модели доступны референсы и `edit`/`extend`. Вышла 7 декабря |
| Быстрее, особенно при видео на входе | [HappyWan Prime](https://openrouter.ai/alibaba/happywan-prime) | $0.34 / $0.70 / $1.40 за 5 с. Входное видео в 720p — $0.084/с | Тот же набор возможностей. При 5 с входного и 5 с выходного видео по ставкам 720p выходит $1.12, у обычной HappyWan — $1.00 |
| Недорогая проверка движения и вертикальный черновик | [Grok Imagine Video 1.5 Lite](https://openrouter.ai/x-ai/grok-imagine-video-1.5-lite) | $0.10 / $0.15 за 5 с, 480p / 720p, +$0.01 за входное изображение | 1–15 с, с первым кадром, 9:16. На 1080p OpenRouter описывает апскейл с 720p |
| Черновик с двумя ключевыми кадрами | [Gemini Omni 1.2 Flash](https://openrouter.ai/google/gemini-omni-1.2-flash) | ~$0.116 в 360p / ~$0.348 в 720p за 5 с по опубликованной ставке со звуком | 3–15 с, 9:16 и 16:9, до 4K. Есть редактирование и продолжение. Проверить доступность Google на реальном сервере |
| Ролик для соцсетей по фото или сценарию | [HappyHorse 1.1](https://openrouter.ai/alibaba/happyhorse-1.1) | $0.494 / $0.639 за 5 с, 720p / 1080p | 3–15 с, первый кадр и референсы. Уже в локальном каталоге. Версия 1.0 при 1080p стоит $0.847 за те же 5 с |
| Демо товара с музыкой, голосом или исходным видео | [HeyGen Video](https://openrouter.ai/heygen/heygen-video-1) | $0.10 / $0.175 за 5 с, 480p / 768p. В 768p с референсами базовый выход $0.25 плюс $0.04 за референсное изображение по SKU | 5–30 с, до 2K, синтезирует речь, атмосферу и эффекты. Отдельная линейка HeyGen Avatar работает от готовой речи |
| Многокадровый клип с опорными материалами | [Seedance 2.5 Flash](https://openrouter.ai/bytedance/seedance-2.5-flash) | ~$0.756 за 5 с в 720p 16:9 без входного видео по формуле проекта | До 30 с и 720p. Параметр автоматической длительности требует отдельной оценки. Обычная 2.5 остаётся для 1080p |
| Очень дешёвый 16:9-сториборд | [mischief 1](https://openrouter.ai/tbc/mischief-1) | $0.025 за 5 с в 480p / $0.05 в 720p | Нужен первый кадр, только 16:9, 3 или 5 с. Для вертикальных товаров Grok Lite подходит лучше |

HappyWan и HappyWan Prime объявляют до 50 изображений, 10 видео и 10 аудио в референсном режиме. Порты и ограничения стоит проектировать по режимам, учитывая совместимость кадров и референсов. Wan 3.0 и Wan 3.0 Prime уже есть в Kaskad, а обе HappyWan добавляют до 45 секунд и явные операции редактирования и продолжения. У Wan 3.0 на публичной странице видел промоцену ниже базового SKU, поэтому ориентир для предварительного резерва взят из API. [HappyWan](https://openrouter.ai/alibaba/happywan) · [Wan 3.0](https://openrouter.ai/alibaba/wan-3.0) · [Контракт Video API](https://openrouter.ai/docs/guides/overview/multimodal/video-generation)

### Исчезнувшие ID

Семь локальных видео-ID отсутствуют в свежем списке. Каждый также вернул 404 на `GET /api/v1/model/{author}/{slug}`: Wan 2.6, Wan 2.7, Seedance 1.5 Pro, Kling 3.0 Pro, Kling 3.0 Standard, Kling O1, Sora 2 Pro. У некоторых ещё есть публичные страницы или история в рейтингах. В старом графе при замене проверять порты и настройки: например, переносить анимацию клипа с Wan 2.7 на HappyWan можно через один и тот же первый кадр, а перенос референсов требует явной проверки. Для старого текстового Sora подбирать модель по формату и бюджету. [Каталог Video API](https://openrouter.ai/api/v1/videos/models) · [Рейтинги видео](https://openrouter.ai/rankings/video)

### Что показал пробный sync

Запустил штатный скрипт на временной копии. Он записал **31 видео, 65 изображений и 3 текста**, затем завершился с кодом **1** из-за семи старых записей в `OVERRIDES`. Из публичного каталога вычитаются скрытые Avatar IV и два preview-ID изображений. Это важное свойство автоматизации: ошибка процесса приходит после записи файла.

1. **HappyWan через один sync получает промт и два кадра.** Референсные порты берутся из ручной карты. Поля `supported_tasks` и `required_input_modalities` отбрасываются. Поэтому HappyWan, Omni и Grok не получают общую поддержку `edit`/`extend`. Отправщик также не передаёт `task` и `previous_job_id`. Для продолжения по ID предпочтительно передавать ID сохранённой задачи, проверенной на принадлежность текущему пользователю. [Video API](https://openrouter.ai/docs/guides/overview/multimodal/video-generation#editing-and-extending-videos)
2. **Новые Avatar 6 и 6 Turbo появляются без входа аудио.** В пробном каталоге их единственный порт — промт, хотя API требует аудио. У mischief 1 первый кадр получился необязательным. Эти модели требуют проверки обязательных входов до постановки в очередь. [Video API](https://openrouter.ai/api/v1/videos/models) · [Avatar 6](https://openrouter.ai/heygen/heygen-avatar-6) · [mischief 1](https://openrouter.ai/tbc/mischief-1)
3. **Текущая оценка недосчитывает видеореференсы HappyWan.** Код возвращает $0.50 за 5 с в 720p и без видеовхода, и для запроса с видеовходом. По SKU API за каждые 5 с такого входа нужно учесть ещё $0.50. У HeyGen Video есть отдельные ставки длительности в референсном режиме и сбор за входные изображения. Длину файлов стоит измерять на сервере и учитывать в резерве. Для динамического биллинга сохранить достаточно данных о входе и выбранном режиме. [HappyWan](https://openrouter.ai/alibaba/happywan) · [Video SKU](https://openrouter.ai/api/v1/videos/models)
4. **Автодлительность Seedance может дать отрицательную цену.** На Seedance 2.5 Flash локальный `estimate()` вернул **−$0.1512** при `duration: "-1"`, 720p. Денежная конвертация ограничивает резерв нулём, даже если генерация будет платной. `-1` следует показывать как «Авто» с отдельной оценкой либо временно исключить из доступных длительностей. [Video SKU](https://openrouter.ai/api/v1/videos/models)
5. **Черновики выбирают первое значение массива и выключают звук.** У Omni 1.2 первым идёт 720p, хотя в каталоге есть 360p. После выключения звука расчёт вернул `null`, потому что каталог публикует только SKU со звуком. Возможность звука, управление им и значение по умолчанию нужны отдельно: HeyGen Video генерирует звук, хотя `generate_audio` у него не заявлен. [Video API](https://openrouter.ai/docs/guides/overview/multimodal/video-generation)

## Изображения

| Сценарий | Модель | Тариф / поддержка |
|---|---|---|
| Дешёвые итерации по фото товара | [FLUX 3 Image Klein](https://openrouter.ai/black-forest-labs/flux-3-image-klein) | $0.008 за 768, $0.009 за 1K, $0.014 за 2K, $0.036 за 4K. До 10 референсов |
| Дешёвая 1K-генерация и редактирование | [FLUX 3.1 Image](https://openrouter.ai/black-forest-labs/flux-3-1-image) | $0.0075 в low и $0.015 в high на 1K, до 10 референсов. У каждой комбинации качества и разрешения свой тариф |
| Предсказуемая цена карточек | [Seedream 5.0 Flash](https://openrouter.ai/bytedance-seed/seedream-5-0-flash) | $0.018 за выход, до 14 референсов и 2K. [Seedream 5.5](https://openrouter.ai/bytedance-seed/seedream-5-5) — от $0.020, +$0.008 за референс, до 10 референсов |
| Пакет вариантов для Best-of | [Qwen Image 2.1 Turbo](https://openrouter.ai/qwen/qwen-image-2.1-turbo) | $0.0184 за 1K или 2K, до 10 референсов и 6 выходов за запрос. Kaskad сейчас ограничивает интерфейс четырьмя |
| Текст на изображении, сложные правки и вариации | [GPT Image 2.6 Sunburst](https://openrouter.ai/openai/gpt-image-2.6-sunburst) / [Flare](https://openrouter.ai/openai/gpt-image-2.6-flare) | $5/M токенов текста на входе, $8/M токенов изображения на входе, $30/M токенов изображения на выходе. До 16 референсов. Тестировать отдельно сохранение логотипа и кириллицу |
| Перенос товара в новую сцену | [Nano Banana 2.1](https://openrouter.ai/google/gemini-nano-banana-2.1) | 1K/2K/4K, до 14 референсов, $30/M выходных image-токенов в Image API. Проверить доступ с рабочего сервера |
| Недорогая графика для обложек | [Recraft V4.1 Flash v2](https://openrouter.ai/recraft/recraft-v4.1-flash-v2) | $0.007 за изображение, доступны 3:4 и 9:16. У этого ID каталог не заявляет референсы |

**Что заработает после обновления метаданных.** В выделенном Image API 61 из 67 моделей одновременно заявляет 3:4 и приём референсов на уровне модели. Лучшие кандидаты выше используют параметры, которые текущий адаптер уже умеет отправлять: промт, референсы, разрешение, пропорции, качество, число вариантов. Это совместимость по контракту. Для диктуемого брендом текста, ценников и точных надписей остаётся детерминированная нода «Текст на картинку». [Каталог](https://openrouter.ai/api/v1/images/models) · [Контракт Image API](https://openrouter.ai/docs/guides/overview/multimodal/image-generation)

**Функции, требующие адаптера или проверки.** Kaskad не отправляет `output_format`, `size`, `markup`, параметры GIF и параметры редактирования по маске. У GPT Image 2.6 в проверенной записи выделенного API заявлен GIF. Публичное описание также упоминает SVG, но проверенная запись `/endpoints` для этих ID его не перечисляет, поэтому поддержку SVG именно для 2.6 нужно подтвердить перед выводом в интерфейс. Также реестр посылает `background: auto` для MAI Image 2.7 и Flash, хотя эти endpoints объявляют только `opaque` и `transparent`. Для пяти моделей с несколькими endpoints проверил метаданные обоих маршрутов. Синхронизация берёт первый, тогда как сам запрос явного маршрута не задаёт. [Настройки Image API](https://openrouter.ai/docs/guides/overview/multimodal/image-generation#quality-and-output-format) · [GPT Image 2.6 /endpoints](https://openrouter.ai/api/v1/images/models/openai/gpt-image-2.6-sunburst/endpoints) · [MAI Image 2.7 Flash /endpoints](https://openrouter.ai/api/v1/images/models/microsoft/mai-image-2.7-flash/endpoints)

**Что ушло из выделенного Image API.** `inclusionai/ming-image-0.1-design`, `inclusionai/ming-image-0.1-design-layer`, `microsoft/mai-image-2.5`, `microsoft/mai-image-2.5-pro`, `openai/gpt-5-image-mini`, `openai/gpt-image-1`, `openai/gpt-image-1-mini` и `x-ai/grok-imagine-image-quality`. Нынешний `openai/gpt-image-2`, на котором завязаны карточки продавца, шаблоны, режиссёр и тестовый план агента, в каталоге есть. Его можно сохранить как базу сравнения до проверки замены. [Каталог Image API](https://openrouter.ai/api/v1/images/models)

## Что обновлять в Kaskad по порядку

1. Сохранить возможность открыть старые графы и заменить недоступные ноды вручную. Развязать статус устаревших записей курации и результат записывающего sync. Проверить, есть ли обязательные порты и корректны ли значения по умолчанию. Закрыть отрицательные оценки и недосчёт платных входов до массового включения.
2. Вывести в подборку **HappyWan**, **Grok Imagine Video 1.5 Lite**, **FLUX 3 Image Klein** и **Seedream 5.0 Flash**. Первым контрольным сценарием взять фото товара, вертикальный 5-секундный ролик и карточку 3:4. Изображения можно передавать inline. Видео и аудио из Kaskad сейчас требуют подписанных ссылок через публичный HTTPS.
3. Подключить референсы и режимы HappyWan. Проверить режимы Seedance 2.5 Flash и HeyGen Video по разным SKU. Включать Gemini Omni 1.2 и Nano Banana 2.1 там, где доступны нужные маршруты Google. README Kaskad фиксирует прежние отказы Google AI Studio для российских запусков. Актуальный доступ с рабочего сервера зависит от маршрута и настроек ключа.
4. Сравнить **GPT Image 2.6 Sunburst**, **Nano Banana 2.1** и **Seedream 5.5** на своих предметных фотографиях. Оценивать сохранность формы и упаковки, кириллицу, фон, стоимость удачного результата и время, включая повторы. Отдельно проверить генерацию, редактирование и валидацию цены на вертикальных и горизонтальных входах.

## Границы проверки

Публичный каталог и endpoint-метаданные сверены 8 декабря 2026 по Москве. `npm run typecheck` завершился успешно. Пробный sync и проверку параметров/оценок провёл во временной копии. Платные генерации не запускал. Доступность из рабочего региона и настройки конкретного ключа, фактическое списание, качество русского голоса, текста и визуалов требуют живых тестов. Рекомендации к внедрению основаны на совместимости, цене и сценариях приложения.

Текстовые модели, оценка видео, TTS, STT, музыка и эффекты разобраны в [сопутствующем аудите](openrouter-audio-text-2026-12-08.md).

## Полный срез видео

Статус относится к локальному каталогу от 25 сентября. «Новая» означает, что ID появится для Kaskad при обновлении. Цены в таблице кандидатов выше. Источник строк и тарифов — [Video API](https://openrouter.ai/api/v1/videos/models).

| Модель | Статус | Секунды | Разрешение | Кадры | 9:16 | Задачи API |
|---|---|---|---|---|---|---|
| [alibaba/happyhorse-1.0](https://openrouter.ai/alibaba/happyhorse-1.0) | Есть | 3–15 | 720p, 1080p | first | Да | — |
| [alibaba/happyhorse-1.1](https://openrouter.ai/alibaba/happyhorse-1.1) | Есть | 3–15 | 720p, 1080p | first | Да | — |
| [alibaba/happywan](https://openrouter.ai/alibaba/happywan) | Новая | 2–45 | 480p, 720p, 1080p | first, last | Да | generate, edit, extend |
| [alibaba/happywan-prime](https://openrouter.ai/alibaba/happywan-prime) | Новая | 2–45 | 480p, 720p, 1080p | first, last | Да | generate, edit, extend |
| [alibaba/wan-3.0](https://openrouter.ai/alibaba/wan-3.0) | Есть | 2–30 | 480p, 720p, 1080p | first, last | Да | — |
| [alibaba/wan-3.0-prime](https://openrouter.ai/alibaba/wan-3.0-prime) | Есть | 2–30 | 480p, 720p, 1080p | first, last | Да | — |
| [black-forest-labs/flux-3-video](https://openrouter.ai/black-forest-labs/flux-3-video) | Есть | 5–20 | 720p, 1080p, 2K, 4K | first, last | Да | — |
| [black-forest-labs/flux-video-edit](https://openrouter.ai/black-forest-labs/flux-video-edit) | Есть | — | — | — | — | edit |
| [black-forest-labs/flux-video-upscale](https://openrouter.ai/black-forest-labs/flux-video-upscale) | Есть | — | — | — | — | — |
| [bytedance/seedance-2.0](https://openrouter.ai/bytedance/seedance-2.0) | Есть | 4–15 | 480p, 720p, 1080p, 4K | first, last | Да | — |
| [bytedance/seedance-2.0-fast](https://openrouter.ai/bytedance/seedance-2.0-fast) | Есть | 4–15 | 480p, 720p | first, last | Да | — |
| [bytedance/seedance-2.0-mini](https://openrouter.ai/bytedance/seedance-2.0-mini) | Есть | 4–15 | 480p, 720p | first, last | Да | — |
| [bytedance/seedance-2.5](https://openrouter.ai/bytedance/seedance-2.5) | Есть | 4–30 + авто | 480p, 720p, 1080p | first, last | Да | — |
| [bytedance/seedance-2.5-flash](https://openrouter.ai/bytedance/seedance-2.5-flash) | Новая | 4–30 + авто | 480p, 720p | first, last | Да | — |
| [google/gemini-omni-1.1-flash](https://openrouter.ai/google/gemini-omni-1.1-flash) | Новая | 3–10 | 720p, 1080p, 4K, 360p | first, last | Да | generate, edit, extend |
| [google/gemini-omni-1.2-flash](https://openrouter.ai/google/gemini-omni-1.2-flash) | Новая | 3–15 | 720p, 1080p, 4K, 360p | first, last | Да | generate, edit, extend |
| [google/veo-3.1](https://openrouter.ai/google/veo-3.1) | Есть | 4, 6, 8 | 720p, 1080p, 4K | first, last | Да | — |
| [google/veo-3.1-fast](https://openrouter.ai/google/veo-3.1-fast) | Есть | 4, 6, 8 | 720p, 1080p, 4K | first, last | Да | — |
| [google/veo-3.1-lite](https://openrouter.ai/google/veo-3.1-lite) | Есть | 4, 6, 8 | 720p, 1080p | first, last | Да | — |
| [heygen/avatar-iv](https://openrouter.ai/heygen/avatar-iv) | Скрыта | — | 720p, 1080p | — | Да | — |
| [heygen/heygen-avatar-6](https://openrouter.ai/heygen/heygen-avatar-6) | Новая | — | 1080p, 2K | — | — | — |
| [heygen/heygen-avatar-6-turbo](https://openrouter.ai/heygen/heygen-avatar-6-turbo) | Новая | — | 1080p, 2K | — | — | — |
| [heygen/heygen-video-1](https://openrouter.ai/heygen/heygen-video-1) | Новая | 5–30 | 480p, 768p, 1080p, 2K | first | Да | — |
| [minimax/hailuo-2.3](https://openrouter.ai/minimax/hailuo-2.3) | Есть | 6, 10 | 1080p | first | — | — |
| [minimax/hailuo-3](https://openrouter.ai/minimax/hailuo-3) | Есть | 5–15 | 2K | first, last | Да | — |
| [minimax/hailuo-3-max](https://openrouter.ai/minimax/hailuo-3-max) | Есть | 5–15 | 768p, 480p | first, last | Да | — |
| [runway/aleph-2](https://openrouter.ai/runway/aleph-2) | Есть | — | — | — | Да | — |
| [runway/gen-4.5](https://openrouter.ai/runway/gen-4.5) | Есть | 2–10 | 720p | first | Да | — |
| [tbc/mischief-1](https://openrouter.ai/tbc/mischief-1) | Новая | 3, 5 | 480p, 720p | first | — | — |
| [x-ai/grok-imagine-video](https://openrouter.ai/x-ai/grok-imagine-video) | Есть | 1–15 | 480p, 720p | first | Да | generate, edit, extend |
| [x-ai/grok-imagine-video-1.5](https://openrouter.ai/x-ai/grok-imagine-video-1.5) | Есть | 1–15 | 480p, 720p, 1080p | first, last | Да | — |
| [x-ai/grok-imagine-video-1.5-lite](https://openrouter.ai/x-ai/grok-imagine-video-1.5-lite) | Новая | 1–15 | 480p, 720p, 1080p | first | Да | — |

## Полный срез изображений

Параметры и минимальные ставки из первого endpoint в ответе на модель, как в текущем sync. Если есть несколько единиц биллинга, ставки приведены отдельно. Токенная ставка указана за миллион выходных токенов. Перед расчётом итоговой цены нужны тариф входа, размер, качество и прочие надбавки. [Image API](https://openrouter.ai/api/v1/images/models).

| Модель | Статус | Референсы | 3:4 / 9:16 | Выходов за запрос | Выходная ставка от |
|---|---|---:|---|---:|---|
| [black-forest-labs/flux-3-1-image](https://openrouter.ai/black-forest-labs/flux-3-1-image) | Новая | 0–10 | 3:4 / 9:16 | 1 | $0.0075 за изображение |
| [black-forest-labs/flux-3-image](https://openrouter.ai/black-forest-labs/flux-3-image) | Новая | 0–10 | 3:4 / 9:16 | 1 | $0.041 за изображение |
| [black-forest-labs/flux-3-image-klein](https://openrouter.ai/black-forest-labs/flux-3-image-klein) | Новая | 0–10 | 3:4 / 9:16 | 1 | $0.008 за изображение |
| [black-forest-labs/flux.2-flex](https://openrouter.ai/black-forest-labs/flux.2-flex) | Есть | 0–8 | 3:4 / 9:16 | 1 | $0.06 за Мп |
| [black-forest-labs/flux.2-klein-4b](https://openrouter.ai/black-forest-labs/flux.2-klein-4b) | Есть | 0–4 | 3:4 / 9:16 | 1 | $0.014 за Мп |
| [black-forest-labs/flux.2-max](https://openrouter.ai/black-forest-labs/flux.2-max) | Есть | 0–8 | 3:4 / 9:16 | 1 | $0.07 за Мп |
| [black-forest-labs/flux.2-pro](https://openrouter.ai/black-forest-labs/flux.2-pro) | Есть | 0–8 | 3:4 / 9:16 | 1 | $0.03 за Мп |
| [bytedance-seed/seedream-4.5](https://openrouter.ai/bytedance-seed/seedream-4.5) | Есть | 0–14 | 3:4 / 9:16 | 10 | $0.04 за изображение |
| [bytedance-seed/seedream-5-0-flash](https://openrouter.ai/bytedance-seed/seedream-5-0-flash) | Новая | 0–14 | 3:4 / 9:16 | 1 | $0.018 за изображение |
| [bytedance-seed/seedream-5-0-lite](https://openrouter.ai/bytedance-seed/seedream-5-0-lite) | Есть | 0–14 | 3:4 / 9:16 | 4 | $0.035 за изображение |
| [bytedance-seed/seedream-5-0-pro](https://openrouter.ai/bytedance-seed/seedream-5-0-pro) | Есть | 0–14 | 3:4 / 9:16 | 1 | $0.045 за изображение |
| [bytedance-seed/seedream-5-5](https://openrouter.ai/bytedance-seed/seedream-5-5) | Новая | 0–10 | 3:4 / 9:16 | 1 | $0.02 за изображение |
| [google/gemini-2.5-flash-image](https://openrouter.ai/google/gemini-2.5-flash-image) | Есть | 0–3 | 3:4 / 9:16 | 1 | $30 за 1 млн токенов |
| [google/gemini-3-pro-image](https://openrouter.ai/google/gemini-3-pro-image) | Есть | 0–14 | 3:4 / 9:16 | 1 | $120 за 1 млн токенов |
| [google/gemini-3-pro-image-preview](https://openrouter.ai/google/gemini-3-pro-image-preview) | Скрыта | 0–14 | 3:4 / 9:16 | 1 | $60 за 1 млн токенов |
| [google/gemini-3.1-flash-image](https://openrouter.ai/google/gemini-3.1-flash-image) | Есть | 0–14 | 3:4 / 9:16 | 1 | $60 за 1 млн токенов |
| [google/gemini-3.1-flash-image-preview](https://openrouter.ai/google/gemini-3.1-flash-image-preview) | Скрыта | 0–14 | 3:4 / 9:16 | 1 | $60 за 1 млн токенов |
| [google/gemini-3.1-flash-lite-image](https://openrouter.ai/google/gemini-3.1-flash-lite-image) | Есть | 0–14 | 3:4 / 9:16 | 1 | $30 за 1 млн токенов |
| [google/gemini-nano-banana-2.1](https://openrouter.ai/google/gemini-nano-banana-2.1) | Новая | 0–14 | 3:4 / 9:16 | 1 | $30 за 1 млн токенов |
| [krea/k3-edit](https://openrouter.ai/krea/k3-edit) | Новая | 1–8 | — / 9:16 | 1 | $0.03 за изображение |
| [krea/krea-2-large](https://openrouter.ai/krea/krea-2-large) | Есть | 0–1 | 3:4 / 9:16 | 1 | $0.06 за изображение |
| [krea/krea-2-medium](https://openrouter.ai/krea/krea-2-medium) | Есть | 0–1 | 3:4 / 9:16 | 1 | $0.03 за изображение |
| [krea/krea-2-medium-turbo](https://openrouter.ai/krea/krea-2-medium-turbo) | Есть | 0–1 | 3:4 / 9:16 | 1 | $0.015 за изображение |
| [meta/muse-image](https://openrouter.ai/meta/muse-image) | Есть | 0–10 | 3:4 / 9:16 | 10 | $0.01 за изображение |
| [microsoft/mai-image-2.6](https://openrouter.ai/microsoft/mai-image-2.6) | Есть | 0–5 | 3:4 / 9:16 | 1 | $38 за 1 млн токенов |
| [microsoft/mai-image-2.6-flash](https://openrouter.ai/microsoft/mai-image-2.6-flash) | Есть | 0–5 | 3:4 / 9:16 | 1 | $19 за 1 млн токенов |
| [microsoft/mai-image-2.7](https://openrouter.ai/microsoft/mai-image-2.7) | Новая | 0–5 | 3:4 / 9:16 | 1 | $34 за 1 млн токенов |
| [microsoft/mai-image-2.7-flash](https://openrouter.ai/microsoft/mai-image-2.7-flash) | Новая | 0–5 | 3:4 / 9:16 | 1 | $10 за 1 млн токенов |
| [minimax/minimax-h3-image](https://openrouter.ai/minimax/minimax-h3-image) | Новая | 0–16 | 3:4 / 9:16 | 10 | $3.8 за 1 млн токенов |
| [minimax/minimax-h3-image-highspeed](https://openrouter.ai/minimax/minimax-h3-image-highspeed) | Новая | 0–16 | 3:4 / 9:16 | 10 | $7.6 за 1 млн токенов |
| [openai/gpt-5-image](https://openrouter.ai/openai/gpt-5-image) | Есть | 0–16 | — / — | 10 | $40 за 1 млн токенов |
| [openai/gpt-5.4-image-2](https://openrouter.ai/openai/gpt-5.4-image-2) | Есть | 0–16 | 3:4 / 9:16 | 10 | $30 за 1 млн токенов |
| [openai/gpt-image-2](https://openrouter.ai/openai/gpt-image-2) | Есть | 0–16 | 3:4 / 9:16 | 10 | $30 за 1 млн токенов |
| [openai/gpt-image-2.5-flare](https://openrouter.ai/openai/gpt-image-2.5-flare) | Есть | 0–16 | 3:4 / 9:16 | 10 | $30 за 1 млн токенов |
| [openai/gpt-image-2.5-sunburst](https://openrouter.ai/openai/gpt-image-2.5-sunburst) | Есть | 0–16 | 3:4 / 9:16 | 10 | $30 за 1 млн токенов |
| [openai/gpt-image-2.6-flare](https://openrouter.ai/openai/gpt-image-2.6-flare) | Новая | 0–16 | 3:4 / 9:16 | 10 | $30 за 1 млн токенов |
| [openai/gpt-image-2.6-sunburst](https://openrouter.ai/openai/gpt-image-2.6-sunburst) | Новая | 0–16 | 3:4 / 9:16 | 10 | $30 за 1 млн токенов |
| [qwen/qwen-image-2.1-pro](https://openrouter.ai/qwen/qwen-image-2.1-pro) | Новая | 0–10 | 3:4 / 9:16 | 6 | $0.046 за изображение |
| [qwen/qwen-image-2.1-turbo](https://openrouter.ai/qwen/qwen-image-2.1-turbo) | Новая | 0–10 | 3:4 / 9:16 | 6 | $0.0184 за изображение |
| [qwen/qwen-image-3](https://openrouter.ai/qwen/qwen-image-3) | Есть | 0–3 | 3:4 / 9:16 | 6 | $0.03 за изображение |
| [qwen/qwen-image-3-pro](https://openrouter.ai/qwen/qwen-image-3-pro) | Есть | 0–3 | 3:4 / 9:16 | 6 | $0.04 за изображение |
| [recraft/recraft-v2](https://openrouter.ai/recraft/recraft-v2) | Новая | — | 3:4 / 9:16 | 6 | $0.022 за изображение |
| [recraft/recraft-v3](https://openrouter.ai/recraft/recraft-v3) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.04 за изображение |
| [recraft/recraft-v4](https://openrouter.ai/recraft/recraft-v4) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.04 за изображение |
| [recraft/recraft-v4-pro](https://openrouter.ai/recraft/recraft-v4-pro) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.25 за изображение |
| [recraft/recraft-v4-pro-vector](https://openrouter.ai/recraft/recraft-v4-pro-vector) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.3 за изображение |
| [recraft/recraft-v4-styles](https://openrouter.ai/recraft/recraft-v4-styles) | Есть | 1–10 | 3:4 / 9:16 | 6 | $0.035 за изображение |
| [recraft/recraft-v4-styles-pro](https://openrouter.ai/recraft/recraft-v4-styles-pro) | Есть | 1–10 | 3:4 / 9:16 | 6 | $0.1 за изображение |
| [recraft/recraft-v4-styles-pro-vector](https://openrouter.ai/recraft/recraft-v4-styles-pro-vector) | Есть | 1–10 | 3:4 / 9:16 | 6 | $0.12 за изображение |
| [recraft/recraft-v4-styles-vector](https://openrouter.ai/recraft/recraft-v4-styles-vector) | Есть | 1–10 | 3:4 / 9:16 | 6 | $0.05 за изображение |
| [recraft/recraft-v4-vector](https://openrouter.ai/recraft/recraft-v4-vector) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.08 за изображение |
| [recraft/recraft-v4.1](https://openrouter.ai/recraft/recraft-v4.1) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.035 за изображение |
| [recraft/recraft-v4.1-flash](https://openrouter.ai/recraft/recraft-v4.1-flash) | Есть | — | 3:4 / 9:16 | 6 | $0.007 за изображение |
| [recraft/recraft-v4.1-flash-v2](https://openrouter.ai/recraft/recraft-v4.1-flash-v2) | Новая | — | 3:4 / 9:16 | 6 | $0.007 за изображение |
| [recraft/recraft-v4.1-pro](https://openrouter.ai/recraft/recraft-v4.1-pro) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.21 за изображение |
| [recraft/recraft-v4.1-pro-vector](https://openrouter.ai/recraft/recraft-v4.1-pro-vector) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.3 за изображение |
| [recraft/recraft-v4.1-utility](https://openrouter.ai/recraft/recraft-v4.1-utility) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.035 за изображение |
| [recraft/recraft-v4.1-utility-pro](https://openrouter.ai/recraft/recraft-v4.1-utility-pro) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.21 за изображение |
| [recraft/recraft-v4.1-vector](https://openrouter.ai/recraft/recraft-v4.1-vector) | Есть | 0–1 | 3:4 / 9:16 | 6 | $0.08 за изображение |
| [sourceful/riverflow-v2-fast](https://openrouter.ai/sourceful/riverflow-v2-fast) | Есть | 0–4 | 3:4 / 9:16 | 1 | $0.02 за изображение |
| [sourceful/riverflow-v2-pro](https://openrouter.ai/sourceful/riverflow-v2-pro) | Есть | 0–10 | 3:4 / 9:16 | 1 | $0.15 за изображение |
| [sourceful/riverflow-v2.5-fast](https://openrouter.ai/sourceful/riverflow-v2.5-fast) | Есть | 0–4 | 3:4 / 9:16 | 1 | $0.019 за изображение |
| [sourceful/riverflow-v2.5-pro](https://openrouter.ai/sourceful/riverflow-v2.5-pro) | Есть | 0–10 | 3:4 / 9:16 | 1 | $0.13 за изображение |
| [sourceful/riverflow-v2.6-pro](https://openrouter.ai/sourceful/riverflow-v2.6-pro) | Новая | 0–10 | 3:4 / 9:16 | 1 | $0.13 за изображение |
| [tencent/hy-image-v3.5-preview](https://openrouter.ai/tencent/hy-image-v3.5-preview) | Новая | 0–20 | 3:4 / 9:16 | 1 | $1.6 за 1 млн токенов |
| [tencent/hy-world-2.1-panorama](https://openrouter.ai/tencent/hy-world-2.1-panorama) | Новая | — | — / — | 1 | $1.6 за 1 млн токенов |
| [x-ai/grok-imagine-image-2.0](https://openrouter.ai/x-ai/grok-imagine-image-2.0) | Есть | 0–5 | 3:4 / 9:16 | 10 | $0.04 за изображение |
