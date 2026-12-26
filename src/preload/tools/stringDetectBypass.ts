import { type Hooker } from "js-hooker";
import type { PreHookOption } from "../../types";
import { AbstractTool } from "../classes/abstractTool";

export class StringDetectBypass extends AbstractTool {
    onMount(_config: never, hooker: Hooker): void {
        if (globalThis.self !== globalThis.top) {
            // iframe为保证hook速度 由另一个preload负责
            return
        }
        hooker.hookMethod(Function.prototype, "toString", {
            beforeMethodInvoke(_args, abortController, thisArg, tempMethodResult) {
                if (typeof thisArg === "function" && hooker.isHooked(thisArg)) {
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
        })
    }
    override get preHookMethodList(): PreHookOption[] {
        return [
            {
                parent: Function.prototype,
                methodName: "toString",
                id: "pre#Function.prototype.toString",
                type: "method"
            }
        ]
    }
    override get isSupportIframe(): boolean {
        return false
    }
}