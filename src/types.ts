import { type HookType } from "js-hooker";
export const VERSION_CODE = 3;
export const ConfigKeys = [
    "removeCsp",
    "bypassConsoleDetect",
    "blockClipboardWrite",
    "blockConsole",
    "blockError",
    "blockStringCodeExecute",
    "stringDetectBypass",
    "printStackInLogs",
    "allowContextMenu",
    "disableCacheApi",
    "blockServiceWorker",
    "blockStorageOperation",
    "changeLanguageLocation",
    "injectWorker",
    "mockLocation",
    "mockLocationConfig",
    "enchantConsoleDetectBypass"

]
export const DefaultExtensionConfig = {
    removeCsp: false,
    bypassConsoleDetect: false,
    blockClipboardWrite: false,
    blockConsole: false,
    blockError: false,
    blockStringCodeExecute: false,
    stringDetectBypass: false,
    printStackInLogs: false,
    allowContextMenu: false,
    enableContextMenu: true,
    disableCacheApi: false,
    blockServiceWorker: false,
    blockStorageOperation: false,
    changeLanguageLocation: "unset",
    injectWorker: false,
    mockLocation: false,
    mockLocationConfig: {
        latitude: 0,
        longitude: 0,
        altitude: null,
        accuracy: 100,
        altitudeAccuracy: null,
        heading: null,
        speed: null
    },
    enchantConsoleDetectBypass: false,
    autoCheckUpdate: true
};
export type ExtensionConfig = typeof DefaultExtensionConfig;
export type IpcObject = {
    getConfig: () => ExtensionConfig
    getWorkerPreloadUrl: () => string
    isSubFrame: () => boolean
    getExtensionId: () => string
}
export type PreHookOption = {
    parent: any
    methodName: string
    type: HookType
    id: string
    useAsyncHook?: boolean
}
export type SnapshotJson = {
    metadata: {
        version: number,
        host: string
    },
    data: {
        cookie: chrome.cookies.Cookie[],
        localStorage: {
            key: string,
            value: string
        }[],
        sessionStorage: {
            key: string,
            value: string
        }[]
    }
}
export interface LanguageLocation {
    timezone: string;
    navigatorLanguages: string[];
    acceptLanguage: string;
    locationString: string
}
export const languageLocations: {
    [key: string]: LanguageLocation
} = {
    "en-US": {
        timezone: "America/New_York",
        navigatorLanguages: ["en-US", "en"],
        acceptLanguage: "en-US,en;q=0.9",
        locationString: "Eastern Daylight Time"
    },
    "ja": {
        timezone: "Asia/Tokyo",
        navigatorLanguages: ["ja", "ja-JP", "en-US", "en"],
        acceptLanguage: "ja,ja-JP;q=0.9,en-US;q=0.8,en;q=0.7",
        locationString: "日本標準時"
    },
    "ko-KR": {
        timezone: "Asia/Seoul",
        navigatorLanguages: ["ko-KR", "ko", "en-US", "en"],
        acceptLanguage: "ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7",
        locationString: "한국 표준시"
    },
    "ru-RU": {
        timezone: "Europe/Moscow",
        navigatorLanguages: ["ru-RU", "ru", "en-US", "en"],
        acceptLanguage: "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7",
        locationString: "Москва, стандартное время"
    },
    "en-GB": {
        timezone: "Europe/London",
        navigatorLanguages: ["en-GB", "en"],
        acceptLanguage: "en-GB,en;q=0.9",
        locationString: "British Summer Time"
    },
    "en-SG": {
        timezone: "Asia/Singapore",
        navigatorLanguages: ["en-SG", "en-US", "en"],
        acceptLanguage: "en-SG,en-US;q=0.9,en;q=0.8",
        locationString: "Singapore Standard Time"
    },
    "fr-FR": {
        timezone: "Europe/Paris",
        navigatorLanguages: ["fr-FR", "fr", "en-US", "en"],
        acceptLanguage: "fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7",
        locationString: "heure d’été d’Europe centrale"
    },
    "en-IN": {
        timezone: "Asia/Kolkata",
        navigatorLanguages: ["en-IN", "en-US", "en", "hi"],
        acceptLanguage: "en-IN,en-US;q=0.9,en;q=0.8,hi;q=0.7",
        locationString: "India Standard Time"
    },
    "vi-VN": {
        timezone: "Asia/Ho_Chi_Minh",
        navigatorLanguages: ["vi-VN", "vi", "en-US", "en"],
        acceptLanguage: "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        locationString: "Giờ Đông Dương"
    }
}
export interface UserScriptMetadata {
    name: string,
    id: string,
    description: string,
    versionCode: number,
    versionName: string,
    scope: string[]
}
export interface UserScriptPersist extends UserScriptMetadata {
    code: string
    enabled: boolean
}