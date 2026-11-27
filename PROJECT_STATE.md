# 当前维护快照

更新时间：2026-11-27 Asia/Shanghai。
项目：独立公开 DeepTutor 个性化档案；本地版本内容与此文件同属一个发布提交。
阶段：桌面 PDF/PPT 划译可在阅读栏开关，保留词典释义并使用伴读选择的模型，已完成桌面验收。线上 SHA 以远端 main 为准。
本次 Git 基线：6027b7df269c6fa208715fc76a126af36846bf40，维护分支 main。

目标：公开可复现的完整改动、测试与开发时间线，持续保留隐私和上游许可边界。
本次范围：阅读器开关和浮窗、伴读选模传递、桌面短上下文翻译端点、合同、补丁和合成回归。
已完成验证：生产构建、桌面部署和重启、Chromium 合成 PDF、后端合成测试、真实伴读模型的合成 PPTX 划译及公开复现。
尚未验证：无文字层的图片内容属于首版范围外。未验收 CLI 网页交互和完整上游测试集。
决策：D5 采用页内浮窗，模型划译由用户控制，D1 至 D4 继续适用。
修改入口：docs/READING_LOOKUP.md、docs/CHANGE_INVENTORY.md、upstream/manifest.json 和 archive/source-provenance.json。
授权边界：已授权后续 DeepTutor 成果同步；不包含私人运行数据或强制改写历史。
NEXT ACTION：维护新修改时按 docs/MAINTAINING.md 完成验证、脱敏导出与远端核验；没有待实施的本次功能改动。
证据：docs/VALIDATION.md 记录验证范围；WORK_LOG.md 记录本次导出；真实私有证据只留维护者本机。
