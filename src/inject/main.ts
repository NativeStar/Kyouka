import { getHooker, Tools, waitOriginObject, setMenuElement } from "./tools"
import type { Hooker } from "js-hooker";
let hooker: Hooker;
let extensionId: string | null;
async function init() {
    const currentScript = document.currentScript as HTMLScriptElement;
    if (!currentScript) {
        alert("Failed to get current script!")
        return
    }
    extensionId = currentScript.getAttribute("extension-id");
    const extensionMenuHtmlPath = currentScript.getAttribute("menu-html-src");
    const extensionMenuCssPath = currentScript.getAttribute("menu-css-src");
    const extensionVersion = currentScript.getAttribute("extension-version");
    if (!extensionId || !extensionVersion || !extensionMenuHtmlPath || !extensionMenuCssPath) {
        alert("Failed to get extension id or version!")
        return
    }
    const menuContainer = document.createElement("div");
    const menuShadowRoot = menuContainer.attachShadow({ mode: "closed" });
    const menuHtml = await fetch(extensionMenuHtmlPath).then(res => res.text());
    const menuDocument = new DOMParser().parseFromString(menuHtml, "text/html");
    const menuCssLinkElement = document.createElement("link");
    menuCssLinkElement.rel = "stylesheet";
    menuCssLinkElement.href = extensionMenuCssPath;
    menuDocument.head.appendChild(menuCssLinkElement);
    menuShadowRoot.append(menuDocument.head, menuDocument.body);
    menuShadowRoot.getElementById("titleText")?.insertAdjacentText("afterbegin", `Kyouka-${extensionVersion}`);
    document.body.appendChild(menuContainer);
    currentScript.remove();
    document.addEventListener(`${extensionId}-daemonEvent`, async (e) => {
        if (!Reflect.has(e, "detail")) return
        const dialog = menuShadowRoot.getElementById("root") as HTMLDialogElement | null;
        if (!dialog) {
            alert("failed to open menu!")
            return
        }
        const eventDetail: string = (e as CustomEvent).detail;
        if (eventDetail === "openDialog") {
            dialog.open ? dialog.close() : dialog.show();
        } else if (eventDetail === "openWithResetPosition") {
            dialog.style.top = "25%";
            dialog.style.left = "25%";
            dialog.open ? dialog.close() : dialog.show();
        }
    })

    document.addEventListener(`${extensionId}-userScriptEvent`, async (e) => {
        if (!Reflect.has(e, "detail")) return;
        const event = e as CustomEvent;
        switch (event.detail.type) {
            case "getHooker":
                document.dispatchEvent(new CustomEvent(`${extensionId}-response`, { detail: { type: "getHooker", result: hooker }, bubbles: false, cancelable: true, composed: false }));
                break;
            case "callTool":
                if (event.detail.tool && event.detail.tool in Tools) {
                    Tools[event.detail.tool]?.();
                }
            case "waitRemoteInit":
                document.dispatchEvent(new CustomEvent(`${extensionId}-response`, { detail: { type: "waitRemoteInit" }, bubbles: false, cancelable: true, composed: false }));
        }

    });
    setMenuElement(menuContainer);
    //等待preload设置干净的OriginObject
    await waitOriginObject();
    hooker = getHooker();
    document.dispatchEvent(new CustomEvent(`${extensionId}-response`, { detail: { type: "waitRemoteInit" } }));
    initDom(menuShadowRoot);
}
function initDom(shadow: ShadowRoot) {
    const titleBar = shadow.getElementById("menuTitleBar") as HTMLDivElement;
    const root = shadow.getElementById("root") as HTMLDialogElement;
    const tooltip = shadow.getElementById("tooltip") as HTMLSpanElement;
    // 阻止操作穿透
    {
        root.addEventListener("click", event => {
            event.stopPropagation();
            event.preventDefault();
        });
        root.addEventListener("pointerdown", event => {
            event.stopPropagation();
            event.preventDefault();
        });
        titleBar.addEventListener("mousedown", event => {
            //屏蔽鼠标中键
            if (event.button === 1) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        })
    }
    //拖动
    {
        let dragging = false;
        let startX = 0;
        let startY = 0;
        let offsetX = 0;
        let offsetY = 0;
        titleBar.addEventListener("pointerdown", event => {
            event.stopPropagation();
            dragging = true;
            startX = event.clientX
            startY = event.clientY
            titleBar.setPointerCapture(event.pointerId);
        });
        document.addEventListener("pointermove", event => {
            if (dragging) {
                event.preventDefault();
                event.stopPropagation();
                offsetX = startX - event.clientX;
                offsetY = startY - event.clientY;
                startX = event.clientX
                startY = event.clientY
                root.style.left = (root.offsetLeft - offsetX) + "px";
                root.style.top = (root.offsetTop - offsetY) + "px";
            }
        });
        titleBar.addEventListener("pointercancel", () => dragging = false);
        document.addEventListener("pointerup", event => {
            if (dragging) {
                event.stopPropagation();
                dragging = false;
                titleBar.releasePointerCapture(event.pointerId);
            }
        });
    }
    //关闭按钮
    {
        const closeButton = shadow.getElementById("closeButton") as HTMLButtonElement;
        closeButton.addEventListener("pointerdown", (e) => {
            e.stopPropagation();
            e.preventDefault();
            root.close();
        });
    }
    // 类型选择
    {
        const typeChangeButtons = root.getElementsByClassName("typeButton");
        const typedToolList = root.getElementsByClassName("toolList") as HTMLCollectionOf<HTMLDivElement>
        for (const typeChangeButton of typeChangeButtons) {
            typeChangeButton.addEventListener("click", (event) => {
                event.stopImmediatePropagation();
                const targetType = typeChangeButton.getAttribute("targetType")
                for (const tool of typedToolList) {
                    tool.style.display = tool.getAttribute("type") === targetType ? "flex" : "none";
                }
                for (const button of typeChangeButtons) {
                    button === typeChangeButton ? button.classList.add("typeSelected") : button.classList.remove("typeSelected");
                }
            })
        }
    }
    // 工具按钮
    {
        const toolButtons = root.getElementsByClassName("toolButton") as HTMLCollectionOf<HTMLButtonElement>
        for (const toolButton of toolButtons) {
            //主功能执行
            toolButton.addEventListener("click", (event) => {
                event.stopPropagation();
                const toolName = toolButton.getAttribute("tool") ?? null;
                //由contentScript负责
                if (!toolName) {
                    //检查event属性
                    const eventName = toolButton.getAttribute("event") ?? null;
                    if (eventName) {
                        document.dispatchEvent(new CustomEvent(`${extensionId}-contentEvent`, { detail: eventName, bubbles: false, cancelable: true, composed: false }));
                    }
                    return
                }
                if (toolName in Tools) {
                    Tools[toolName]!();
                } else {
                    alert(`Error: Tool not found:${toolName}`)
                }
            });
            //副功能执行
            if (toolButton.hasAttribute("subTool") || toolButton.hasAttribute("subEvent")) {
                const originAddEventListener = hooker.ensureOriginExecutable<typeof HTMLElement.prototype.addEventListener>(HTMLElement.prototype.addEventListener);
                originAddEventListener.call(toolButton, "contextmenu", (event) => {
                    event.stopImmediatePropagation();
                    event.preventDefault();
                    const subToolName = toolButton.getAttribute("subTool") ?? null;
                    if (!subToolName) {
                        //检查subEvent属性
                        const subEventName = toolButton.getAttribute("subEvent") ?? null;
                        if (subEventName) {
                            document.dispatchEvent(new CustomEvent(`${extensionId}-contentEvent`, { detail: subEventName, bubbles: false, cancelable: true, composed: false }));
                        }
                        return
                    }
                    if (subToolName in Tools) {
                        Tools[subToolName]!();
                    } else {
                        alert(`Error: SubTool not found:${subToolName}`)
                    }
                })
            }
            // tooltip
            if (toolButton.hasAttribute("tooltip")) {
                toolButton.addEventListener("pointerenter", () => {
                    tooltip.hidden = false;
                    tooltip.textContent = toolButton.getAttribute("tooltip") ?? "";
                    // 换行
                    tooltip.innerHTML = tooltip.innerHTML.replaceAll("\\n", "<br/>");
                });
                toolButton.addEventListener("pointermove", (event) => {
                    tooltip.style.left = (event.clientX + 10) + "px";
                    tooltip.style.top = (event.clientY + 10) + "px";
                });
                toolButton.addEventListener("pointerleave", () => {
                    tooltip.hidden = true;
                })
            }
        }
    }
    //帮助按钮
    {
        const helpButtons = root.getElementsByClassName("helpButton") as HTMLCollectionOf<HTMLButtonElement>
        for (const button of helpButtons) {
            button.addEventListener("click", (event) => {
                event.stopPropagation();
                const help = button.getAttribute("helpText");
                if (!help) {
                    alert("Error: Help text not found")
                    return
                }
                alert(help.replaceAll("\\n", "\n"));
            });
        }
    }
    //禁用右键
    {
        const originAddEventListener = hooker.ensureOriginExecutable<typeof HTMLElement.prototype.addEventListener>(HTMLElement.prototype.addEventListener);
        originAddEventListener.call(root, "contextmenu", event => {
            event.preventDefault();
            event.stopImmediatePropagation();
        });
    }
    //没毛用小动画
    {
        let titleTextIsBlack = true;
        setInterval(() => {
            titleTextIsBlack = !titleTextIsBlack;
            titleBar.style.color = titleTextIsBlack ? "black" : "white";
        }, 450);
    }
    {
        // 修复某些页面上布局异常
        const typedToolList = root.getElementsByClassName("toolList") as HTMLCollectionOf<HTMLDivElement>
        for (const tool of typedToolList) {
            tool.style.display = tool.getAttribute("type") === "document" ? "flex" : "none";
        }

    }
}
init();