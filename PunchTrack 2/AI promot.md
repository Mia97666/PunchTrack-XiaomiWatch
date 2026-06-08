创建一个拳击速度计算App，需求文档中包含五部分，仔细阅读DESIGN.MD/PRODUCT.MD/PunchTrack动作检测算法设计文档.md 这三个文档，index.html则是前端原型设计，图标则是APP的图标。参考这些文档进行开发
使用 Expo 开发，同时生成 iOS 和 Android 版本。
自动创建 GitHub 仓库并提交初始代码，github账密在账密文件夹下面。



我现在要开发一个拳击速度计算App，请参考“需求”文件夹下的文件进行开发，需求文档中包含五部分，仔细阅读DESIGN.MD、PRODUCT.MD、PunchTrack动作检测算法设计文档.md 这三个文档。index.html则是前端原型设计，图标则是APP的图标。自动创建 GitHub 仓库并提交初始代码，github账密、邮箱账密在账密文件夹下面。

启动全自动移动开发模式：

1. 初始化 Expo 项目，配置 EAS Build
2. 连接 Supabase 项目: [自动创建Project URL]
3. 配置 GitHub Actions 自动流水线
4. 集成 Sentry 监控
5. 创建开发、测试、生产三个环境

要求：
- 生成完整项目代码
- 自动提交到 GitHub
- 触发第一次构建
- 输出 TestFlight 和 Google Play 上传链接
- 过程中自动生成的账号密码或token都要记录下来以免丢失。




"使用以下 Supabase Personal Access Token 自动创建项目：

Token: sbp_fajsdljfewidcnlszaldkfjdcnada

权限范围：
- 创建新项目
- 管理数据库
- 配置认证和存储

请：
1. 验证 Token 有效性
2. 列出我可用的 Organizations
3. 在默认 Organization 中创建新项目
4. 返回 Project URL 和 Anon Key"