# 沉浸式阅读划词释义

在 DeepTutor v1.7.1 同一干净副本应用本仓库的桌面后端和前端补丁。PDF 及由 LibreOffice 生成 PDF 的 PPT/PPTX 共用文字层。图片内文字需要页面本身具备文字层。模型划译支持同页最长 480 字符的选区。

- 在阅读栏切换「悬停查词」。启用后在英语单词上停留约半秒，鼠标移开即收起。
- 划选同页英文后，释义出现在批注菜单上部。线代、微积分和 Python 的课程术语以课件文字和标题辅助判断。
- 在「悬停查词」旁用「划选时使用模型翻译」图标开关本次阅读的模型划译。选区浮窗也可以开启。只有本地释义缺失或有多个通用候选时才发模型请求，已有的「词典释义」和返回的「模型译文」会同时显示。
- 模型划译跟随伴读聊天框里的模型选择。未单独选择时使用伴读默认模型。发送范围为选文及最多 320 个上下文字符。

## 构建通用离线词典

术语内置在前端。要为普通词汇加入更全面的离线释义，在构建前运行仓库中的生成器。只需在准备数据时联网。

```powershell
# 从已应用补丁的源码根目录执行
$dictionaryRevision = '39cfb9672c0906b63569e0453c2e6abfb9ab182a'
$dictionarySource = "https://raw.githubusercontent.com/skywind3000/ECDICT/$dictionaryRevision"
curl.exe --fail --location "$dictionarySource/ecdict.csv" --output ecdict.csv
curl.exe --fail --location "$dictionarySource/LICENSE" --output ecdict.LICENSE
python web/scripts/prepare-reading-dictionary.py ecdict.csv ecdict.LICENSE
# 随后按 v1.7.1 构建文档运行 npm run build。
```

生成器核对源 CSV 和许可证的 SHA-256，在 `web/public/reading-dictionary` 生成 26 个本地数据分片和来源、许可文件。浏览器只请求以首字母命名的同源静态文件，匹配在浏览器内完成。

## 验证

- 合成 PDF 浏览器测试在 `web/tests/e2e/pdf-reading-resize.audit.ts`，使用运行中的前端和合成 API 响应。选择含普通词汇的测试需要先生成通用词典。
- 对有依赖的桌面 v1.7.1 核心运行 `python tools/check_quick_reading_translation.py overrides/desktop -v`（从公开归档根目录，令 `PYTHONPATH` 指向具备依赖的核心）。测试使用合成页面和替身模型，检查资料权限、选文核验以及发给模型的上下文界限。
