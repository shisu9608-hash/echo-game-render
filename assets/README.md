# 素材目录

## 尸体的位图（可选）

把生成好的图片放到这个目录，命名 **`body.png`**，然后刷新页面即可。
代码会自动用它盖住 SVG 版本；如果文件不存在，就继续用 SVG，不会报错。

### 尺寸与构图要求（重要）

- **画幅比例 2.4 : 1**（例如 1200×500）。比例不对会被等比缩放，验尸分区的框就对不上了。
- **头在左边，脚在右边**，身体横躺。
- **视角：从上方约 40° 俯视**，能看到背部和侧脸。
- **背景透明**（PNG 带 alpha），因为要贴在地板上。

### 推荐提示词

英文（大多数生成器效果更好）：

```
flat vector illustration of a dead man lying on the floor of a modern office,
high angle view about 40 degrees from above, head to the left, feet to the right,
wearing a light grey shirt and dark navy trousers, one shoe missing,
small pool of dark red blood under the back of the head,
flat colors only, no gradients, no outline strokes,
limited palette: slate grey, dark teal, warm amber rim light from upper left, deep red,
clean readable silhouette, crime scene, noir atmosphere,
plain transparent background, wide composition 2.4:1,
no text, no watermark, no extra limbs
```

中文：

```
平面矢量插画，一名男子仰躺或侧躺在现代办公室地板上，
从上方约 40 度俯视，头朝左、脚朝右，横构图，
浅灰衬衫、深蓝西裤，掉了一只鞋，后脑下方有一小滩暗红血迹，
纯平涂、不要渐变、不要描边，配色只有石板灰、暗青、左上暖色边缘光、深红，
剪影干净、缩小也认得出，犯罪现场、冷峻气氛，
透明背景，画面宽高比 2.4:1，不要文字水印，不要多余肢体
```

### 生成后

1. 命名为 `body.png`，放进 `assets/`
2. 两个窗口都按 Ctrl+F5
3. 场景里和验尸面板里都会换成这张图，验尸分区仍然可以点击

如果比例或构图跟我这边不一致，告诉我，我改分区坐标去对齐你的图，不用重新生成。
