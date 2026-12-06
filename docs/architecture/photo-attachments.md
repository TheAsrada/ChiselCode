<a name="фото-в-терминальном-чате"></a>

# Photo in terminal chat

[Architecture](../architecture.md) · [Photo in messages](../interactive.md#photos-in-messages) · [Testing terminals](../opentui-terminal-matrix.md#photos-in-chat)

<a name="решение"></a>

## Solution

Composer stores organized attachments in the tab controller next to the draft text. When inserting, the editor owner, controller generation, and cancel signal are checked. Before queuing a message, the application checks the capabilities of the committed model and the availability of a copy. The text and the list of IDs are queued in one operation. Changing editor, mode, or tab does not redirect an accepted request.

The photo is stored in the session as a block `image` with UUID, name, MIME and dimensions. The private copy is published atomically before the link is written. Published files can belong to multiple draft and history snapshots. Only a short signature gets into the index, and the preview reads the file by UUID. Other saved message types are read in the same format.

<a name="запрос-к-модели"></a>

## Model query

`imageInput` describes the model's capabilities for custom photos. `toolImages` serves temporary tool pictures. OpenAI Chat serializes `image_url`, Anthropic Messages - `image` with base64 source, ChatGPT Responses - `input_image`. Encoding occurs at the driver boundary. When the byte budget is exhausted, images of recent messages are saved first. For an inaccessible file or an old photo outside the budget, a signature is sent. Side query text snapshots and context summary also use captions. The uncompressed last user request can only contain photos.

<a name="отрисовка"></a>

## Rendering

In alternate screen, placement and cropping is done by OpenTUI. Thumbnails in the feed are prepared within the visible area and released when leaving it. In split-footer, the loaded preview is published via `ScrollbackSurface` before later messages. When you change a conversation, the pending publication of the old frame is canceled. If graphics are not available, the fallback displays the names and sizes in the same card.

<a name="кадры"></a>

## Personnel

The footage was taken from the working form and OpenTUI chat via `captureSpans()` in a terminal without a pixel protocol.

- [Obsidian, draft with two attachments](../assets/photo-attachments/obsidian-draft.png)
- [Obsidian, cards in history](../assets/photo-attachments/obsidian-chat.png)
- [Paper, narrow window](../assets/photo-attachments/paper-compact-chat.png)
