# 在 Codex 中查看并调整选材

在本 Skill 目录运行。工作台按当前会话隔离。项目里已有工作台或指定了浏览器地址时，先用 `status` 找回该会话自己的入口，避免把其他会话的地址当作接收方。

## 对话示例

下面的 ID 只演示命令结构。先核对本次检索结果或网页限定清单，按实际任务替换。每一步在对应事件发生后执行，不能预先批量跑完。

```sh
node scripts/workbench.mjs open --title "运营看板" --question "第一屏优先展示什么？"
node scripts/workbench.mjs sync --decision "首屏|趋势和异常" --question "希望哪种视觉风格？"
node scripts/workbench.mjs sync --decision "风格|深色、低干扰" --phase confirm --question "按这版需求执行吗？"
```

在 Codex 中显示返回的链接和同一个问题，等用户回答。需要选材且用户确认后，再开始检索。没有访谈的任务直接 open，默认进入筛选。只看工具时，用 design.mjs 检索后将适用工具通过 `--candidate` 或 `--pick` 写入。

```sh
node scripts/workbench.mjs sync --phase selecting
node scripts/search.mjs --query "悬停 卡片" --limit 12
node scripts/workbench.mjs sync --pick "ac-3d-card|总览卡片|以轻微透视指示可点击" --pick "playwright|回归测试|复查窄屏与键盘操作"
```

在正文逐项展示选用清单和位置。按实际进展分次写回，验收失败时只写进度，不能提升状态。修改了已验收实现时先重新标为 applied。若重做整批选择，用 `sync --phase selecting` 清除旧结果后再同步。返回访谈用 `sync --question "新问题"`。没有网页清单约束时，搜索脚本只在本会话处于筛选且一小时内有更新时加入候选，最多展示 100 项。按查询并行返回的结果合并去重。仅看推荐用 `--phase suggested`。没有适用项时说明缺口。

```sh
node scripts/workbench.mjs sync --applied "ac-3d-card" --progress "总览卡已接入，正在测触屏。"
node scripts/workbench.mjs sync --applied "playwright"
node scripts/workbench.mjs sync --verified "ac-3d-card,playwright" --progress "电脑和手机视口均已通过。"
node scripts/workbench.mjs status
```

## 中断和回看

- `url` 指向本次任务，`panel` 是可在 Codex 右侧打开的本机 Markdown 清单。对话是唯一的提问入口，浏览器负责预览、主动改选和返还清单。用户无需在两端重输要求。只在用户主动点发送时交接。手动发出的清单仍以实际收到的内容为准。
- 本机服务闲置约两小时后退出。重新执行 status 可启动服务并取回入口。若使用全局安装，保留工作台仓库。仓库迁移后使用 `MOTION_ATLAS_ROOT` 指向可信仓库，或核对本机改动后重新安装。不要在其他项目目录猜测 server.mjs 的位置。
- 只在用户指定回看历史对话时，从有据可查的历史结果建独立只读视图。例如 `node scripts/workbench.mjs open --review --title "设计回看" --candidate "ac-3d-card|卡片"`。可加 `--source-thread 原会话UUID` 提供返回链接。只读页无法发送，`status --review` 找回该页。检索记录不能证明选用或实施。
- 不读取后台聊天、未公开数据或模型内部推理。仅向本机工作台写入必要的设计决定、问题和选材摘要。不要将工作台链接、会话文件或本地素材发布到仓库。
- 查到当前项目已入库原创时，用 `sync --result "own-实际ID|使用位置|预览说明|http://127.0.0.1:端口/页面/"` 列出实际成果。链接是可选项，仅支持无查询参数的本机预览。回看页用 `sync --review --result ...`。这些记录不能用来扩大候选，不能把仅看过的示例登记为成果。
