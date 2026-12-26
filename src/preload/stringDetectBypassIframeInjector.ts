import { Hooker } from "js-hooker";
function doInject(e: Event) {
    const extensionId: string | null = (e as CustomEvent).detail ?? null
    if (!extensionId) return
    document.removeEventListener("kyouka-preload-cfg", doInject);
    const hooker = new Hooker({
        internalHookTag: extensionId
    });
    hooker.hookMethod(Function.prototype, "toString", {
        beforeMethodInvoke(_args, abortController, thisArg, tempMethodResult) {
            if (typeof thisArg === "function" && (hooker.isHooked(thisArg) || Reflect.has(thisArg, extensionId))) {
                let originMethod = hooker.getOriginExecutable<Function>(thisArg);
                if (!originMethod) {
                    // 应对iframe.contentWindow.Function.prototype.toString.apply类检测
                    // 此时thisArg已经是被hook的对象
                    originMethod = hooker.originReference.Reflect.get(thisArg, hooker.internalSymbol)
                }
                tempMethodResult.current = `function ${(originMethod ?? thisArg).name}() { [native code] }`
                abortController.abort();
            }
        },
        afterMethodInvoke(_args, tempMethodResult, thisArg) {
            //内部方法代码
            if (tempMethodResult.current.includes('TypeError("Function.prototype.toString requires that ') && typeof thisArg === "function") {
                let originMethod = hooker.getOriginExecutable<Function>(thisArg);
                if (!originMethod) {
                    // 应对iframe.contentWindow.Function.prototype.toString.apply类检测
                    // 此时thisArg已经是被hook的对象
                    originMethod = hooker.originReference.Reflect.get(thisArg, hooker.internalSymbol)
                }
                tempMethodResult.current = `function ${(originMethod ?? thisArg).name}() { [native code] }`
            }
        },
    });
}
if (globalThis.self !== globalThis.top){
    //只在iframe中生效
    document.addEventListener("kyouka-preload-cfg", doInject)
    document.dispatchEvent(new CustomEvent("kyouka-sp-init", {}))
}