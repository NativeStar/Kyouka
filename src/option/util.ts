const audioContext = new AudioContext();
let tempedConfig: { [key: string]: string | boolean };
export async function playButtonCheckChangeAudio(isEnable: boolean) {
    if (audioContext.state === 'suspended') {
        await audioContext.resume();
    }
    const firstOscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    firstOscillator.type = 'triangle';
    firstOscillator.frequency.value = isEnable ? 550 : 920;
    firstOscillator.connect(gainNode);
    const lastOscillator = audioContext.createOscillator();
    lastOscillator.type = 'triangle';
    lastOscillator.frequency.value = isEnable ? 920 : 550;
    lastOscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
    firstOscillator.start();
    lastOscillator.start(audioContext.currentTime + 0.1);
    firstOscillator.stop(audioContext.currentTime + 0.1);
    lastOscillator.stop(audioContext.currentTime + 0.2);
}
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