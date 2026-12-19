import { type Hooker } from "js-hooker";
import { type ExtensionConfig } from "../../types";
import { AbstractTool } from "../classes/abstractTool";

export class EnchantConsoleDetectBypass extends AbstractTool {
    private unmountController: AbortController = new AbortController();
    private originConsoleWarn: typeof console.warn | null = null

    private processErrorEvent(event: ErrorEvent) {
        event.stopImmediatePropagation();
        event.stopPropagation();
        event.preventDefault();
        if (event.error instanceof Error && this.originConsoleWarn) {
            this.originConsoleWarn("Kyouka:这可能是一种罕见的控制台检测方案 该日志内含一个Error对象 一旦对象显示即触发检测 一旦对象显示即触发检测 请自行决定是否查看", EnchantConsoleDetectBypass.wrapErrorMessage(event.error));
        }
    }
    private processRejectionEvent(event: PromiseRejectionEvent) {
        event.stopImmediatePropagation();
        event.stopPropagation();
        event.preventDefault();
        if (event.reason instanceof Error && this.originConsoleWarn) {
            this.originConsoleWarn("Kyouka:这可能是一种罕见的控制台检测方案 该日志内含一个Error对象 一旦对象显示即触发检测 一旦对象显示即触发检测 请自行决定是否查看", EnchantConsoleDetectBypass.wrapErrorMessage(event.reason));
        }
    }
    onMount(config: ExtensionConfig, hooker: Hooker): void {
        // 两个功能冲突且对方效果更强
        this.originConsoleWarn = hooker.originReference.console.warn
        if (config.blockError) return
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