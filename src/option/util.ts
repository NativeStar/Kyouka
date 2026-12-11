const audioContext = new AudioContext();
let tempedConfig: { [key: string]: string | boolean };
// Ai写的
export async function playEffectAudio() {
    if (audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    const now = audioContext.currentTime;
    // 载波
    const carrier = audioContext.createOscillator();
    carrier.type = "sine";
    carrier.frequency.setValueAtTime(1000, now);
    // 调制器
    const modulator = audioContext.createOscillator();
    modulator.type = "sine";
    modulator.frequency.setValueAtTime(500, now);
    // 调制深度
    const modGain = audioContext.createGain();
    modGain.gain.setValueAtTime(850, now);
    // 音量包络
    const envelope = audioContext.createGain();
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(1, now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    // FM 连接
    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(envelope);
    envelope.connect(audioContext.destination);
    carrier.start(now);
    modulator.start(now);
    carrier.stop(now + 0.77);
    modulator.stop(now + 0.77);
}
export async function getChromeConfig<T = any>(key: string, defaultValue: T, skipCache = false): Promise<T> {
    if (!skipCache) {
        const result = await chrome.storage.local.get<{ [key: string]: boolean | string }>(key);
        if (Reflect.has(result, key)) {
            return result[key] as T;
        } else {
            return defaultValue;
        }
    }
    const result = tempedConfig ?? await chrome.storage.local.get<{ [key: string]: boolean | string }>(key);
    //进行配置缓存
    if (!tempedConfig) tempedConfig = result;
    if (Reflect.has(result, key)) {
        return result[key] as T;
    } else {
        return defaultValue;
    }
}
export function showConfirm(content: string) {
    return new Promise<boolean>(resolve => {
        const dialog = document.getElementById("waDialog")! as HTMLDialogElement;
        const dialogText = document.getElementById("dialogText")! as HTMLSpanElement
        const cancelButton = document.getElementById("dialogButtonCancel")! as HTMLButtonElement
        const okButton = document.getElementById("dialogButtonOk")! as HTMLButtonElement
        dialogText.innerText = content
        // 不延迟返回的话连续弹窗时之后的弹窗会直接吞掉 卡死await
        cancelButton.addEventListener("click", () => {
            dialog.open = false
            setTimeout(() => {
                resolve(false)
            }, 150);
        })
        okButton.addEventListener("click", () => {
            dialog.open = false
            setTimeout(() => {
                resolve(true)
            }, 150);
        })
        dialog.open = true
    })
}