import { type Hooker } from "js-hooker";
import { type ExtensionConfig } from "../../types";
import { AbstractTool } from "../classes/abstractTool";
import { ConsoleDetectBypass } from "./consoleDetectBypass";

export class EnchantConsoleDetectBypass extends AbstractTool {
    private unmountController: AbortController = new AbortController();
    private originConsoleWarn: typeof console.warn | null = null

    private processErrorEvent(event: ErrorEvent) {
        event.stopImmediatePropagation();
        event.stopPropagation();
        event.preventDefault();
        if (event.error instanceof Error && this.originConsoleWarn) {
            this.originConsoleWarn("Kyouka:这可能是一种罕见的控制台检测方案 该日志内含一个Error对象 一旦对象显示即触发检测 请自行决定是否查看", EnchantConsoleDetectBypass.wrapErrorMessage(event.error));
        }
    }
    private processRejectionEvent(event: PromiseRejectionEvent) {
        event.stopImmediatePropagation();
        event.stopPropagation();
        event.preventDefault();
        if (event.reason instanceof Error && this.originConsoleWarn) {
            this.originConsoleWarn("Kyouka:这可能是一种罕见的控制台检测方案 该日志内含一个Error对象 一旦对象显示即触发检测 请自行决定是否查看", EnchantConsoleDetectBypass.wrapErrorMessage(event.reason));
        }
    }
    private processAppendElement(elements: (Node | string)[], hooker: Hooker, enableEnchantBypass: boolean) {
        for (let element of elements) {
            try {
                if (element instanceof HTMLIFrameElement && element.contentWindow) {
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "table", {
                        beforeMethodInvoke: (_args, abortController) => {
                            abortController.abort();
                        }
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "debug", {
                        beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, enableEnchantBypass)
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "log", {
                        beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, enableEnchantBypass)
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "info", {
                        beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, enableEnchantBypass)
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "warn", {
                        beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, enableEnchantBypass)
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "error", {
                        beforeMethodInvoke: (args, abortController) => ConsoleDetectBypass.logsBeforeMethodInvokeFunction(args, abortController, enableEnchantBypass)
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "dir", {
                        beforeMethodInvoke: (_args, abortController) => {
                            abortController.abort();
                        }
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "dirxml", {
                        beforeMethodInvoke: (_args, abortController) => {
                            abortController.abort();
                        }
                    })
                    hooker.hookMethod((element.contentWindow as Window & typeof globalThis).console, "clear", {
                        beforeMethodInvoke: (_args, abortController) => {
                            abortController.abort();
                        }
                    })
                }
            } catch { }
        }
    }
    onMount(config: ExtensionConfig, hooker: Hooker): void {
        // 两个功能冲突且对方效果更强
        this.originConsoleWarn = hooker.originReference.console.warn
        // 拦截iframe
        hooker.hookMethod(Node.prototype, "appendChild", {
            afterMethodInvoke: (args) => {
                this.processAppendElement(args, hooker, config.enchantConsoleDetectBypass)
            }
        });
        hooker.hookMethod(Document.prototype, "append", {
            afterMethodInvoke: (args) => {
                this.processAppendElement(args, hooker, config.enchantConsoleDetectBypass)
            }
        });
    }
    onUnmount(): void {
        this.unmountController.abort();
    }
    onPreload(): void {
        globalThis.addEventListener("error", (event) => this.processErrorEvent(event), { signal: this.unmountController.signal, capture: true });
        globalThis.addEventListener("unhandledrejection", (event) => this.processRejectionEvent(event), { signal: this.unmountController.signal, capture: true });
        globalThis.addEventListener("rejectionhandled", (event) => this.processRejectionEvent(event), { signal: this.unmountController.signal, capture: true });
    }
    static wrapErrorMessage(error: Error) {
        return {
            firstLayer: {
                finalLayer: {
                    errorInstance: error
                }
            }
        }
    }
}