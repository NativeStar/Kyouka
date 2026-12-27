# 用户脚本文档
该扩展支持用户脚本功能 和TamperMonkey类似(好吧实际上差远了)

你可以在扩展的配置页面中导入自己编写的用户脚本 脚本需要是一个符合规范的js文件

## 格式
需要在脚本中导出特定名称的元数据对象

导入时脚本不会被执行 因此请不要在元数据块中尝试执行代码(动态获取元数据 拼接字符串等)!

元数据格式:
```javascript
export const KyoukaScriptMetadata = {
    name: "KyoukaUserScriptDemoName",//脚本名称
    id: "demoId",//脚本唯一id
    description: "demoDescription",//脚本描述
    versionCode: 1,//脚本版本号 用于降级安装时发出提醒
    versionName: "1.0.0",//脚本版本名(会对外显示)
    scope: ["*://*/*"],//脚本作用域
    allFrames:false//是否将脚本注入iframe 可留空(默认值false)
};
```

在用户脚本中 你可以通过Kyouka对象调用一些由扩展提供的方法

1.waitRemoteInit

用于等待网页ContentScript初始化完毕以便提供服务 返回Promise\<void>

在调用Kyouka对象内的其他方法前 必须等待该方法执行完毕 否则可能调用失败或卡死await
```javascript
(async () => {
    await Kyouka.waitRemoteInit();
    //后续逻辑...
})();
```

2.getHooker
用于获取扩展程序注入到网页中的jsHooker实例 方便进行hook操作 返回Promise\<Hooker>

```javascript
(async () => {
    await Kyouka.waitRemoteInit();
    const hooker = await Kyouka.getHooker();
    //后续逻辑...
    hooker.hookMethod//....
})();
```

3.callTool
用于调用Kyouka内置工具 详情可查看[tools.ts](./src/inject/tools.ts)
无返回值
```javascript
(async () => {
    await Kyouka.waitRemoteInit();
    //自动调用屏蔽分享
    Kyouka.callTool("blockShare");
})();
```