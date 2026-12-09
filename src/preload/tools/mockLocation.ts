import { type Hooker } from "js-hooker"
import { type ExtensionConfig, type PreHookOption } from "../../types";
import { AbstractTool } from "../classes/abstractTool";
export class MockLocation extends AbstractTool {
    onMount(config: ExtensionConfig, hooker: Hooker): void {
        if (!globalThis.isSecureContext) {
            // 非https都不支持这个api
            return
        }
        hooker.hookAccessor(GeolocationCoordinates.prototype, "latitude", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.latitude
            },
        });
        hooker.hookAccessor(GeolocationCoordinates.prototype, "longitude", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.longitude
            },
        });
        hooker.hookAccessor(GeolocationCoordinates.prototype, "altitude", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.altitude
            }
        });
        hooker.hookAccessor(GeolocationCoordinates.prototype, "accuracy", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.accuracy
            }
        });
        hooker.hookAccessor(GeolocationCoordinates.prototype, "altitudeAccuracy", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.altitudeAccuracy
            }
        });
        hooker.hookAccessor(GeolocationCoordinates.prototype, "heading", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.heading
            }
        });
        hooker.hookAccessor(GeolocationCoordinates.prototype, "speed", {
            beforeGetterInvoke(abortController, _thisArg, tempMethodResult) {
                abortController.abort();
                tempMethodResult.current = config.mockLocationConfig.speed
            }
        });
    }
    onPreload(): void {

    }
    onUnmount(): void {

    }
    get preHookMethodList(): PreHookOption[] {
        return []
    }
}