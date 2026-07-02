import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import * as React from 'react';
import CrazyGLWrapper, { loadGoogleFont, useHeroAnimationFrame, useHeroReady, useScrollProgress, } from '@crazygl/core';
import metadata from './metadata.json';
import './style.css';
const WEIGHT_NAMES = {
    '100': '100', '200': '200', '300': '300', '400': '400', '500': '500',
    '600': '600', '700': '700', '800': '800', '900': '900',
};
function makeClickHandler(prop) {
    return (e) => {
        if (typeof prop === 'function') {
            e.preventDefault();
            prop(e);
            return;
        }
        if (typeof prop === 'string' && prop.length > 0) {
            e.preventDefault();
            if (typeof window !== 'undefined')
                window.location.href = prop;
        }
    };
}
function hexToRgb(h) {
    let s = (h || '').replace('#', '');
    if (s.length === 3)
        s = s.split('').map((c) => c + c).join('');
    const n = parseInt(s, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function lerpColor(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    const r = Math.round(A.r + (B.r - A.r) * t);
    const g = Math.round(A.g + (B.g - A.g) * t);
    const bl = Math.round(A.b + (B.b - A.b) * t);
    return `rgb(${r}, ${g}, ${bl})`;
}
function UnblurTextRevealHero(props) {
    const { rootRef, reducedMotion, interactivity, text = '', ctaLabel = '', onCTAClick = '', animationStyle = 'blur', direction = 'forward', blurAmount = 10, speedPreset = 'natural', fadeDelay = 0.04, scrollStart = 5, scrollEnd = 70, autoplaySeconds = 5, initialColor = '#999999', revealedColor = '#ffffff', glowColor = '#5c9fff', textAlign = 'center', fontSize = 64, lineHeight = 1.2, letterSpacing = -0.01, maxWidth = 900, headingFontFamily = 'Inter', headingFontWeight = '600', transparentBackground = false, bgColor = '#0b0c14', vignetteStrength = 0.3, } = props;
    const ctaText = String(ctaLabel || '').trim();
    const showCta = ctaText.length > 0;
    const ctaHandler = React.useMemo(() => makeClickHandler(onCTAClick), [onCTAClick]);
    const weight = WEIGHT_NAMES[String(headingFontWeight)] ?? '600';
    useHeroReady(props);
    React.useEffect(() => {
        if (!headingFontFamily || headingFontFamily === 'Inherit')
            return;
        try {
            loadGoogleFont(headingFontFamily, {
                weights: ['400', '500', '600', '700', '800', '900'],
            });
        }
        catch { /* non-fatal */ }
    }, [headingFontFamily]);
    const tokens = React.useMemo(() => {
        const out = [];
        let w = 0;
        const lines = String(text || '').replace(/\r/g, '').split('\n');
        for (let li = 0; li < lines.length; li++) {
            const parts = (lines[li] ?? '').split(/(\s+)/).filter((x) => x.length > 0);
            for (const p of parts) {
                if (/^\s+$/.test(p))
                    out.push({ kind: 'space', text: p });
                else
                    out.push({ kind: 'word', text: p, wIdx: w++ });
            }
            if (li < lines.length - 1)
                out.push({ kind: 'br' });
        }
        return out;
    }, [text]);
    const total = tokens.filter((t) => t.kind === 'word').length;
    const wordRefs = React.useRef([]);
    const scrollProg = useScrollProgress(rootRef);
    const autoProgRef = React.useRef(0);
    // Speed preset multiplies fadeDuration: slow=2x, natural=1x, fast=0.5x.
    const speedMul = speedPreset === 'slow' ? 2 : speedPreset === 'fast' ? 0.5 : 1;
    const window = 1 + speedMul * 0.5; // overlap window per word
    useHeroAnimationFrame(rootRef, ({ delta }) => {
        // Strict mode dispatch: `none` autoplays once, `scroll` follows the
        // window. No mixed-mode fallback.
        let progress;
        if (interactivity === 'none') {
            const dur = Math.max(0.5, Number(autoplaySeconds) || 5);
            autoProgRef.current = Math.min(1, autoProgRef.current + delta / dur);
            progress = autoProgRef.current;
        }
        else {
            const sPct = Math.max(0, Math.min(1, (Number(scrollStart) || 0) / 100));
            const ePct = Math.max(sPct + 1e-3, Math.min(1, (Number(scrollEnd) || 100) / 100));
            progress = Math.max(0, Math.min(1, (scrollProg - sPct) / (ePct - sPct)));
        }
        if (reducedMotion)
            progress = 1;
        const N = Math.max(1, total);
        const blur = Math.max(0, Number(blurAmount) || 0);
        // Extend the wavefront so the last word reaches r=1 exactly when
        // progress=1 — otherwise the trailing token finishes at 1/window,
        // which is the long-standing "last word doesn't complete" bug.
        const span = N - 1 + window;
        for (let i = 0; i < total; i++) {
            const el = wordRefs.current[i];
            if (!el)
                continue;
            const idx = direction === 'reverse' ? (total - 1 - i) : i;
            const local = (progress * span - idx) / window;
            const r = Math.max(0, Math.min(1, local));
            // Easing — ease-out cubic
            const eased = 1 - Math.pow(1 - r, 3);
            el.style.color = lerpColor(initialColor, revealedColor, eased);
            if (animationStyle === 'blur') {
                el.style.filter = `blur(${(blur * (1 - eased)).toFixed(2)}px)`;
                el.style.transform = '';
                el.style.opacity = '1';
                el.style.textShadow = '';
            }
            else if (animationStyle === 'slideUp') {
                const y = 24 * (1 - eased);
                el.style.transform = `translateY(${y.toFixed(1)}px)`;
                el.style.opacity = eased.toFixed(2);
                el.style.filter = '';
                el.style.textShadow = '';
            }
            else if (animationStyle === 'scale') {
                const s = 0.7 + 0.3 * eased;
                el.style.transform = `scale(${s.toFixed(3)})`;
                el.style.opacity = eased.toFixed(2);
                el.style.filter = '';
                el.style.textShadow = '';
            }
            else if (animationStyle === 'rotate') {
                const a = -12 * (1 - eased);
                el.style.transform = `rotate(${a.toFixed(2)}deg) translateY(${(8 * (1 - eased)).toFixed(1)}px)`;
                el.style.opacity = eased.toFixed(2);
                el.style.filter = '';
                el.style.textShadow = '';
            }
            else if (animationStyle === 'wave') {
                const wy = (1 - eased) * 18 * Math.sin(i * 0.6 + Date.now() / 250);
                el.style.transform = `translateY(${wy.toFixed(1)}px)`;
                el.style.filter = `blur(${(blur * (1 - eased) * 0.5).toFixed(2)}px)`;
                el.style.opacity = (0.2 + 0.8 * eased).toFixed(2);
                el.style.textShadow = '';
            }
            else if (animationStyle === 'glow') {
                const amt = Math.sin(eased * Math.PI); // peaks mid-reveal
                el.style.textShadow = `0 0 ${(20 + 30 * amt).toFixed(0)}px ${glowColor}, 0 0 ${(40 + 60 * amt).toFixed(0)}px ${glowColor}55`;
                el.style.opacity = (0.45 + 0.55 * eased).toFixed(2);
                el.style.transform = '';
                el.style.filter = '';
            }
        }
    });
    const fallbackFontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    const resolvedFontStack = headingFontFamily && headingFontFamily !== 'Inherit'
        ? `"${headingFontFamily}", ${fallbackFontStack}`
        : `var(--crazygl-font-heading, inherit), ${fallbackFontStack}`;
    const baseStyle = {
        fontFamily: resolvedFontStack,
        fontSize: `${Math.max(14, Number(fontSize) || 64)}px`,
        fontWeight: weight,
        lineHeight: Number(lineHeight) || 1.2,
        letterSpacing: `${Number(letterSpacing) || 0}em`,
        textAlign,
        maxWidth: `${Math.max(280, Number(maxWidth) || 900)}px`,
        width: '100%',
        whiteSpace: 'pre-wrap',
        color: initialColor,
        margin: 0,
        padding: 0,
    };
    const stageStyle = transparentBackground
        ? { background: 'transparent' }
        : { background: bgColor };
    return (_jsxs(_Fragment, { children: [_jsx("crazygl-stage", { style: {
                    ...stageStyle,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    ['--cgl-utr-vignette']: vignetteStrength,
                }, children: !transparentBackground ? (_jsx("div", { className: "crazygl-utr-vignette", "aria-hidden": "true" })) : null }), _jsx("crazygl-content", { children: _jsxs("div", { className: "crazygl-utr-content", style: { textAlign }, children: [_jsx("crazygl-heading", { class: "crazygl-utr-heading", role: "heading", "aria-level": 1, style: baseStyle, children: tokens.map((t, i) => {
                                if (t.kind === 'br')
                                    return _jsx("br", {}, `br-${i}`);
                                if (t.kind === 'space')
                                    return _jsx("span", { children: t.text }, `sp-${i}`);
                                return (_jsx("span", { ref: (el) => { wordRefs.current[t.wIdx] = el; }, className: "crazygl-utr-word", style: {
                                        display: 'inline-block',
                                        willChange: 'transform, filter, opacity, color, text-shadow',
                                    }, children: t.text }, `w-${i}`));
                            }) }), showCta ? (_jsxs("button", { type: "button", className: "crazygl-utr-cta", onClick: ctaHandler, children: [_jsx("span", { children: ctaText }), _jsx("span", { "aria-hidden": "true", className: "crazygl-utr-cta-arrow", children: "\u2192" })] })) : null] }) })] }));
}
export default function UnblurTextReveal(props) {
    return _jsx(CrazyGLWrapper, { hero: UnblurTextRevealHero, metadata: metadata, ...props });
}
export { metadata };
