export default function createPatchView (patchConnection)
{
    const container = document.createElement("div");
    container.style.cssText = `
        width: 100%;
        height: 100%;
        min-width: 720px;
        min-height: 180px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        user-select: none;
        -webkit-user-select: none;
        font-family: 'Courier New', monospace;
        box-sizing: border-box;
        padding: 6px;
    `;

    // Parameter Definitions grouped into navigable < TAG > banks
    const TAG_BANKS = [
        {
            tag: "DSP ENGINE",
            params: [
                { id: "effectMode", label: "EFFECT MODE", min: 0, max: 3, step: 1, def: 0, options: ["HALL REVERB (FDN)", "STEREO CHORUS/FLG", "PING-PONG ECHO", "EARLY REFLECTIONS"] },
                { id: "rblSize",    label: "DRAM BUFFER (RBL)", min: 0, max: 3, step: 1, def: 1, options: ["8K SMP (185 MS)", "16K SMP (371 MS)", "32K SMP (743 MS)", "64K SMP (1486 MS)"] },
                { id: "decay",      label: "DECAY / FEEDBACK", min: 0, max: 98, step: 1.0, fine: 0.5, def: 68, unit: "%" }
            ]
        },
        {
            tag: "TONE & MOD",
            params: [
                { id: "hfDamp",   label: "HF DAMPING CUTOFF", min: 0, max: 100, step: 2.0, fine: 0.5, def: 45, unit: "%" },
                { id: "modRate",  label: "MODULATION RATE",   min: 0.05, max: 8.0, step: 0.15, fine: 0.01, def: 0.45, unit: "HZ" },
                { id: "modDepth", label: "MODULATION DEPTH",  min: 0, max: 100, step: 2.0, fine: 0.5, def: 30, unit: "%" }
            ]
        },
        {
            tag: "SCSP HARDWARE",
            params: [
                { id: "quantMode",  label: "DRAM QUANTIZATION", min: 0, max: 2, step: 1, def: 0, options: ["16-BIT PSEUDO-FLOAT", "RAW 16-BIT PCM", "CLEAN 24-BIT BYPASS"] },
                { id: "inputDrive", label: "INPUT DRIVE (MIXS)", min: -12, max: 12, step: 0.5, fine: 0.1, def: 0, unit: "DB" },
                { id: "dryWet",     label: "DRY / WET (EFSDL)", min: 0, max: 100, step: 2.0, fine: 0.5, def: 45, unit: "%" }
            ]
        }
    ];

    const values = {};
    const paramMeta = {};
    TAG_BANKS.forEach(bank => {
        bank.params.forEach(p => {
            values[p.id] = p.def;
            paramMeta[p.id] = p;
        });
    });

    let activeTagIndex = 0;
    let activeRowIndex = 0;
    let activeExp = 0;
    let isClipping = false;

    // Build Saturn Controller Shell matching Figma Mockup
    container.innerHTML = `
        <style>
            @import url('https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap');

            .saturn-shell {
                position: relative;
                width: 100%;
                max-width: 960px;
                height: 196px;
                background: #D5D5D5;
                border-radius: 32px;
                display: grid;
                grid-template-columns: 22% 52% 26%;
                overflow: hidden;
                box-shadow: 0 8px 24px rgba(0,0,0,0.35), inset 0 2px 2px rgba(255,255,255,0.6);
            }

            /* Subtle horizontal molding groove near bottom edge */
            .saturn-seam {
                position: absolute;
                left: 0;
                right: 0;
                bottom: 24px;
                height: 1px;
                background: #8E8E8E;
                pointer-events: none;
                z-index: 10;
            }

            /* Left Wing: Circular D-Pad */
            .left-wing {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                padding-bottom: 18px;
            }

            .dpad-dish {
                position: relative;
                width: 82px;
                height: 82px;
                border-radius: 50%;
                background: #282828;
                box-shadow: inset 0 2px 5px rgba(0,0,0,0.75);
                display: flex;
                align-items: center;
                justify-content: center;
            }

            .dpad-cross-v, .dpad-cross-h {
                position: absolute;
                background: #424242;
                border-radius: 6px;
                pointer-events: none;
            }
            .dpad-cross-v {
                width: 22px;
                height: 62px;
            }
            .dpad-cross-h {
                width: 62px;
                height: 22px;
            }

            .dpad-hit {
                position: absolute;
                background: transparent;
                border: none;
                cursor: pointer;
                padding: 0;
                z-index: 3;
                border-radius: 4px;
            }
            .dpad-hit:hover { background: rgba(255,255,255,0.08); }
            .dpad-hit:active { background: rgba(255,255,255,0.22); }
            .dpad-up    { top: 6px;    left: 28px; width: 26px; height: 24px; }
            .dpad-down  { bottom: 6px; left: 28px; width: 26px; height: 24px; }
            .dpad-left  { left: 6px;   top: 28px;  width: 24px; height: 26px; }
            .dpad-right { right: 6px;  top: 28px;  width: 24px; height: 26px; }

            /* Center Black Bezel & Inner Screen */
            .center-bezel {
                background: #111111;
                height: calc(100% - 24px);
                padding: 10px 14px 12px 14px;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
            }

            .lcd-screen {
                flex: 1;
                background: #262626;
                padding: 10px 14px 8px 14px;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                color: #F2F2F2;
                font-family: 'Press Start 2P', 'Courier New', monospace;
                position: relative;
            }

            .screen-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 10px;
                letter-spacing: 0.5px;
                color: #FFFFFF;
                border-bottom: 1px solid #3A3A3A;
                padding-bottom: 6px;
            }

            .hw-badge {
                font-size: 7px;
                color: #A8A8A8;
            }
            .hw-badge.clip {
                color: #FF4C4C;
            }

            .param-list {
                display: flex;
                flex-direction: column;
                gap: 5px;
                margin: 4px 0;
            }

            .param-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                font-size: 8.5px;
                padding: 3px 6px;
                cursor: pointer;
                border-radius: 2px;
                color: #BDBDBD;
                transition: background 0.08s;
            }
            .param-row:hover {
                background: rgba(255,255,255,0.06);
            }
            .param-row.active {
                background: #383838;
                color: #FFFFFF;
            }
            .param-row.active .param-cursor {
                visibility: visible;
            }

            .param-left {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .param-cursor {
                visibility: hidden;
                color: #33E84C;
            }
            .param-val {
                color: #FFF638;
                text-align: right;
            }

            .tag-footer {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 12px;
                font-size: 9.5px;
                color: #FFFFFF;
                padding-top: 2px;
            }
            .tag-arrow {
                cursor: pointer;
                padding: 2px 6px;
                border-radius: 3px;
            }
            .tag-arrow:hover {
                background: rgba(255,255,255,0.14);
            }

            /* Right Wing: 6-Button Saturn Cluster */
            .right-wing {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                padding-bottom: 18px;
            }

            .btn-cluster {
                position: relative;
                width: 144px;
                height: 98px;
            }

            .sat-btn {
                position: absolute;
                border-radius: 50%;
                border: none;
                cursor: pointer;
                transition: transform 0.06s, filter 0.08s;
                box-shadow: 0 2px 4px rgba(0,0,0,0.35), inset 0 1px 1px rgba(255,255,255,0.35);
            }
            .sat-btn:hover {
                filter: brightness(1.1);
            }
            .sat-btn:active, .sat-btn.pressed {
                transform: scale(0.91) translateY(1px);
                filter: brightness(0.92);
            }

            /* Top Row: X, Y, Z (smaller dark grey buttons) */
            .btn-x { width: 26px; height: 26px; background: #5C5C5C; left: 10px; top: 44px; }
            .btn-y { width: 26px; height: 26px; background: #5C5C5C; left: 37px; top: 24px; }
            .btn-z { width: 26px; height: 26px; background: #5C5C5C; left: 66px; top: 10px; }

            /* Bottom Row: A (Green), B (Yellow), C (Blue) */
            .btn-a { width: 35px; height: 35px; background: #33E84C; left: 26px; top: 68px; }
            .btn-b { width: 35px; height: 35px; background: #FFF638; left: 61px; top: 48px; }
            .btn-c { width: 35px; height: 35px; background: #3B38FF; left: 95px; top: 32px; }
        </style>

        <div class="saturn-shell" tabindex="0">
            <div class="saturn-seam"></div>

            <!-- Left D-Pad -->
            <div class="left-wing">
                <div class="dpad-dish" title="D-Pad: Up/Down selects parameter, Left/Right adjusts value">
                    <div class="dpad-cross-v"></div>
                    <div class="dpad-cross-h"></div>
                    <button class="dpad-hit dpad-up"    data-nav="up"    aria-label="Up"></button>
                    <button class="dpad-hit dpad-down"  data-nav="down"  aria-label="Down"></button>
                    <button class="dpad-hit dpad-left"  data-nav="left"  aria-label="Left"></button>
                    <button class="dpad-hit dpad-right" data-nav="right" aria-label="Right"></button>
                </div>
            </div>

            <!-- Center Screen -->
            <div class="center-bezel">
                <div class="lcd-screen">
                    <div class="screen-header">
                        <span>ECHO OF SATURN</span>
                        <span class="hw-badge" id="hwStatus">SCSP EXP:00</span>
                    </div>

                    <div class="param-list" id="paramList"></div>

                    <div class="tag-footer">
                        <span class="tag-arrow" id="tagPrev" title="Previous Bank (X)">&lt;</span>
                        <span id="tagLabel">DSP ENGINE</span>
                        <span class="tag-arrow" id="tagNext" title="Next Bank (Y)">&gt;</span>
                    </div>
                </div>
            </div>

            <!-- Right 6-Button Saturn Pad -->
            <div class="right-wing">
                <div class="btn-cluster">
                    <button class="sat-btn btn-x" data-act="prevTag" title="X: Previous Page"></button>
                    <button class="sat-btn btn-y" data-act="nextTag" title="Y: Next Page"></button>
                    <button class="sat-btn btn-z" data-act="resetParam" title="Z: Reset Parameter"></button>
                    <button class="sat-btn btn-a" data-act="nextRow" title="A (Green): Next Parameter"></button>
                    <button class="sat-btn btn-b" data-act="decVal"  title="B (Yellow): Decrease Value"></button>
                    <button class="sat-btn btn-c" data-act="incVal"  title="C (Blue): Increase Value"></button>
                </div>
            </div>
        </div>
    `;

    const shell = container.querySelector(".saturn-shell");
    const paramListEl = container.querySelector("#paramList");
    const tagLabelEl = container.querySelector("#tagLabel");
    const hwStatusEl = container.querySelector("#hwStatus");

    function formatValue (p, val)
    {
        if (p.options)
        {
            const idx = Math.max(0, Math.min(p.options.length - 1, Math.round(val)));
            return p.options[idx];
        }
        const decimals = (p.fine && p.fine < 0.1) ? 2 : (p.fine && p.fine < 1.0) ? 1 : 0;
        const sign = (p.min < 0 && val > 0) ? "+" : "";
        return `${sign}${Number(val).toFixed(decimals)}${p.unit ? " " + p.unit : ""}`;
    }

    function setParamValue (id, newVal)
    {
        const p = paramMeta[id];
        if (!p) return;
        const clamped = Math.max(p.min, Math.min(p.max, newVal));
        const stepUnit = p.fine || p.step || 1;
        const snapped = Math.round(clamped / stepUnit) * stepUnit;
        const finalVal = Number(snapped.toFixed(4));

        values[id] = finalVal;
        patchConnection.sendEventOrValue(id, finalVal);
        renderScreen();
    }

    function adjustActiveParam (dir, isFine = false)
    {
        const bank = TAG_BANKS[activeTagIndex];
        const p = bank.params[activeRowIndex];
        const delta = (isFine && p.fine) ? p.fine : p.step;
        setParamValue(p.id, values[p.id] + dir * delta);
    }

    function cycleTag (dir)
    {
        activeTagIndex = (activeTagIndex + dir + TAG_BANKS.length) % TAG_BANKS.length;
        activeRowIndex = Math.min(activeRowIndex, TAG_BANKS[activeTagIndex].params.length - 1);
        renderScreen();
    }

    function cycleRow (dir)
    {
        const len = TAG_BANKS[activeTagIndex].params.length;
        activeRowIndex = (activeRowIndex + dir + len) % len;
        renderScreen();
    }

    function renderScreen ()
    {
        const bank = TAG_BANKS[activeTagIndex];
        tagLabelEl.textContent = bank.tag;

        paramListEl.innerHTML = "";
        bank.params.forEach((p, idx) => {
            const row = document.createElement("div");
            row.className = "param-row" + (idx === activeRowIndex ? " active" : "");
            row.innerHTML = `
                <div class="param-left">
                    <span class="param-cursor">&gt;</span>
                    <span>${p.label}</span>
                </div>
                <div class="param-val">${formatValue(p, values[p.id])}</div>
            `;

            row.addEventListener("click", (e) => {
                if (activeRowIndex === idx)
                {
                    // Clicking already-selected row increments/cycles value
                    const rect = row.getBoundingClientRect();
                    const clickRightHalf = (e.clientX - rect.left) > (rect.width * 0.65);
                    adjustActiveParam(clickRightHalf ? 1 : 1, false);
                }
                else
                {
                    activeRowIndex = idx;
                    renderScreen();
                }
            });

            row.addEventListener("wheel", (e) => {
                e.preventDefault();
                activeRowIndex = idx;
                adjustActiveParam(e.deltaY < 0 ? 1 : -1, e.shiftKey);
            }, { passive: false });

            paramListEl.appendChild(row);
        });

        if (isClipping)
        {
            hwStatusEl.textContent = "24B CLIP!";
            hwStatusEl.classList.add("clip");
        }
        else
        {
            const expStr = String(activeExp).padStart(2, "0");
            hwStatusEl.textContent = `SCSP EXP:${expStr}`;
            hwStatusEl.classList.remove("clip");
        }
    }

    // D-Pad navigation
    container.querySelectorAll(".dpad-hit").forEach(btn => {
        btn.addEventListener("click", () => {
            const nav = btn.dataset.nav;
            if (nav === "up")    cycleRow(-1);
            if (nav === "down")  cycleRow(1);
            if (nav === "left")  adjustActiveParam(-1, false);
            if (nav === "right") adjustActiveParam(1, false);
        });
    });

    // 6-Button Saturn Pad navigation
    container.querySelectorAll(".sat-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const act = btn.dataset.act;
            if (act === "prevTag") cycleTag(-1);
            if (act === "nextTag") cycleTag(1);
            if (act === "nextRow") cycleRow(1);
            if (act === "decVal")  adjustActiveParam(-1, false);
            if (act === "incVal")  adjustActiveParam(1, false);
            if (act === "resetParam") {
                const p = TAG_BANKS[activeTagIndex].params[activeRowIndex];
                setParamValue(p.id, p.def);
            }
        });
    });

    container.querySelector("#tagPrev").addEventListener("click", () => cycleTag(-1));
    container.querySelector("#tagNext").addEventListener("click", () => cycleTag(1));

    // Keyboard navigation when focused
    shell.addEventListener("keydown", (e) => {
        if (e.key === "ArrowUp")    { e.preventDefault(); cycleRow(-1); }
        if (e.key === "ArrowDown")  { e.preventDefault(); cycleRow(1); }
        if (e.key === "ArrowLeft")  { e.preventDefault(); adjustActiveParam(-1, e.shiftKey); }
        if (e.key === "ArrowRight") { e.preventDefault(); adjustActiveParam(1, e.shiftKey); }
        if (e.key === "Tab")        { e.preventDefault(); cycleTag(e.shiftKey ? -1 : 1); }
    });

    // Subscribe to Cmajor parameter updates from host/automation
    Object.keys(paramMeta).forEach(id => {
        patchConnection.addParameterListener(id, (val) => {
            values[id] = val;
            renderScreen();
        });
        patchConnection.requestParameterValue(id);
    });

    // Subscribe to hardware telemetry endpoints
    patchConnection.addEndpointListener("activeExpOut", (exp) => {
        activeExp = exp;
        renderScreen();
    });
    patchConnection.addEndpointListener("clipOut", (clip) => {
        isClipping = Boolean(clip);
        renderScreen();
    });

    renderScreen();
    return container;
}
