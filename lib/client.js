// dsh-notify-bark — browser half (auto-generated from src/client/index.ts via scripts/sync-client.mjs).
// Do not edit lib/client.js by hand; run `pnpm run build` to regenerate.
window.__ModuleLoader__.load({
  id: "dsh-notify-bark",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  BarkSectionController: () => BarkSectionController,
  BarkSectionIcon: () => BarkSectionIcon,
  BarkSettingsSection: () => BarkSettingsSection,
  EVENT_KEYS: () => EVENT_KEYS,
  NS: () => NS,
  apply: () => apply,
  inject: () => inject,
  parseBodyCharsDraft: () => parseBodyCharsDraft,
  parseDurationDraft: () => parseDurationDraft
});
module.exports = __toCommonJS(index_exports);
var import_dsh_client_store = require("@deepseek-ai/dsh-client-store");

// src/constants.ts
var MIN_BODY_CHARS = 1;
var MAX_BODY_CHARS = 4e3;
var MIN_DURATION_SEC = 0;
var MAX_DURATION_SEC = 3600;

// src/remote-contract.ts
var BARK_REMOTE_PACKAGE = "dsh-notify-bark";
var BARK_REMOTE_NAMESPACE = "barkNotify";
var BARK_REMOTE_SERVICE = BARK_REMOTE_NAMESPACE;
var codec = (typeSymbol) => ({
  mode: "strict",
  typeSymbol,
  create: () => ({ parse: (value) => value })
});
var barkGetValueCodec = codec("dsh-notify-bark#BarkGetValue");
var barkRecordCodec = codec("dsh-notify-bark#BarkRecord");
var barkSetPatchCodec = codec("dsh-notify-bark#BarkSetPatch");
var barkGroupCodec = codec("dsh-notify-bark#BarkGroup");
var barkRemote = {
  package: BARK_REMOTE_PACKAGE,
  descriptors: [
    {
      id: `${BARK_REMOTE_PACKAGE}#barkNotify/get`,
      service: BARK_REMOTE_SERVICE,
      namespace: BARK_REMOTE_NAMESPACE,
      method: "get",
      invocation: { kind: "direct" },
      parameters: [],
      result: barkGetValueCodec
    },
    {
      id: `${BARK_REMOTE_PACKAGE}#barkNotify/set`,
      service: BARK_REMOTE_SERVICE,
      namespace: BARK_REMOTE_NAMESPACE,
      method: "set",
      invocation: { kind: "direct" },
      parameters: [
        { name: "patch", wire: "patch", source: "json", codec: barkSetPatchCodec }
      ],
      result: barkRecordCodec
    },
    {
      id: `${BARK_REMOTE_PACKAGE}#barkNotify/test`,
      service: BARK_REMOTE_SERVICE,
      namespace: BARK_REMOTE_NAMESPACE,
      method: "test",
      invocation: { kind: "direct" },
      parameters: [
        { name: "group", wire: "group", source: "json", codec: barkGroupCodec, acceptsUndefined: true }
      ],
      result: barkRecordCodec
    }
  ]
};

// src/client/BarkIcon.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function BarkSectionIcon(props) {
  const { size, active } = props;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "svg",
    {
      xmlns: "http://www.w3.org/2000/svg",
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: active ? 2 : 1.75,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 3a6 6 0 0 0-6 6v3.5L4 15v1h16v-1l-2-2.5V9a6 6 0 0 0-6-6Z" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M9.5 18a2.5 2.5 0 0 0 5 0" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "18", cy: "6", r: "2.2", fill: "currentColor", stroke: "none" })
      ]
    }
  );
}

// src/client/BarkSettings.tsx
var import_react = require("react");

// src/client/BarkSettings.module.css
var css = ".dshb_section{max-width:760px;color:var(--dsw-alias-label-primary);flex-direction:column;gap:14px;display:flex}.dshb_repositoryLink{align-self:flex-start;color:var(--dsw-alias-state-business-primary);font-size:12px;line-height:20px;text-decoration:underline;text-underline-offset:3px}.dshb_repositoryLink:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:3px}.dshb_intro{color:var(--dsw-alias-label-tertiary);margin:0;font-size:13px;line-height:20px}.dshb_group{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);border-radius:12px;flex-direction:column;gap:10px;padding:12px 14px;display:flex}.dshb_groupTitle{margin:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-secondary)}.dshb_row{align-items:center;gap:10px;display:flex}.dshb_rowWide{align-items:center;gap:10px;flex-wrap:wrap;display:flex}.dshb_check{color:var(--dsw-alias-label-primary);align-items:center;gap:8px;cursor:pointer;font-size:13px;line-height:20px;display:inline-flex}.dshb_check input{accent-color:var(--dsw-alias-state-business-primary);flex:none}.dshb_checkLabel{min-width:0}.dshb_input{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);height:32px;min-width:0;color:var(--dsw-alias-label-primary);font:inherit;border-radius:8px;flex:1;padding:0 10px;font-size:13px}.dshb_input:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}.dshb_input::placeholder{color:var(--dsw-alias-label-tertiary)}.dshb_select{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);height:32px;color:var(--dsw-alias-label-primary);font:inherit;border-radius:8px;padding:0 10px;font-size:13px}.dshb_select:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}.dshb_num{max-width:110px}.dshb_timeInput{max-width:120px;flex:none}.dshb_hint{color:var(--dsw-alias-label-tertiary);margin:0;font-size:12px;line-height:18px}.dshb_mask{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}.dshb_button{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;cursor:pointer;border-radius:8px;flex:none;padding:5px 12px;font-size:13px}.dshb_button:hover:not(:disabled){border-color:var(--dsw-alias-label-dimmed)}.dshb_button:disabled{opacity:0.5;cursor:default}.dshb_buttonDanger{color:var(--dsw-alias-state-error-primary)}.dshb_status{margin:0;font-size:12px;line-height:18px}.dshb_statusOk{color:var(--dsw-alias-state-success-primary);margin:0;font-size:12px;line-height:18px}.dshb_statusError{color:var(--dsw-alias-state-error-primary);margin:0;font-size:12px;line-height:18px}.dshb_label{color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;flex:none}";
var tagId = "dsh-notify-bark/BarkSettings.module.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
  const tag = document.createElement("style");
  tag.dataset.plugin = "dsh-notify-bark";
  tag.dataset.pluginCss = tagId;
  tag.textContent = css;
  document.head.appendChild(tag);
}
var section = "dshb_section";
var repositoryLink = "dshb_repositoryLink";
var intro = "dshb_intro";
var group = "dshb_group";
var groupTitle = "dshb_groupTitle";
var row = "dshb_row";
var rowWide = "dshb_rowWide";
var check = "dshb_check";
var checkLabel = "dshb_checkLabel";
var input = "dshb_input";
var select = "dshb_select";
var num = "dshb_num";
var timeInput = "dshb_timeInput";
var hint = "dshb_hint";
var button = "dshb_button";
var buttonDanger = "dshb_buttonDanger";
var statusOk = "dshb_statusOk";
var statusError = "dshb_statusError";
var label = "dshb_label";

// src/client/BarkSettings.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
var FULLWIDTH_DIGITS = /[\uFF10-\uFF19]/g;
function parseClampedIntDraft(raw, min, max) {
  const normalized = raw.replace(FULLWIDTH_DIGITS, (ch) => String.fromCharCode(ch.charCodeAt(0) - 65248)).trim();
  if (normalized.length === 0) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}
function parseBodyCharsDraft(raw) {
  return parseClampedIntDraft(raw, MIN_BODY_CHARS, MAX_BODY_CHARS);
}
function parseDurationDraft(raw) {
  return parseClampedIntDraft(raw, MIN_DURATION_SEC, MAX_DURATION_SEC);
}
function formatDeliveryTime(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}
function BarkSettingsSection(props) {
  const { t, controller, useSnapshot } = props;
  const snap = useSnapshot((snapshot) => snapshot);
  const [urlDraft, setUrlDraft] = (0, import_react.useState)("");
  const [groupDraft, setGroupDraft] = (0, import_react.useState)(null);
  const [bodyCharsDraft, setBodyCharsDraft] = (0, import_react.useState)(null);
  const [minDurationDraft, setMinDurationDraft] = (0, import_react.useState)(null);
  const [soundDraft, setSoundDraft] = (0, import_react.useState)(null);
  const [dshBaseUrlDraft, setDshBaseUrlDraft] = (0, import_react.useState)(null);
  const [lastSaveArea, setLastSaveArea] = (0, import_react.useState)("url");
  const skipBodyBlurRef = (0, import_react.useRef)(false);
  const skipGroupBlurRef = (0, import_react.useRef)(false);
  const skipDurationBlurRef = (0, import_react.useRef)(false);
  const skipSoundBlurRef = (0, import_react.useRef)(false);
  const skipBaseUrlBlurRef = (0, import_react.useRef)(false);
  (0, import_react.useEffect)(() => {
    void controller.load();
  }, [controller]);
  if (snap.status === "loading") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("loading") });
  }
  if (snap.status === "error") {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: statusError, role: "alert", children: t("loadError", { error: snap.saveError ?? "?" }) });
  }
  const settings = snap.settings;
  const urlPlaceholder = snap.urlConfigured ? t("urlConfigured", { masked: snap.urlMasked }) : t("urlUnconfigured");
  const toggleEvent = (key) => {
    const next = { ...settings.events, [key]: !settings.events[key] };
    setLastSaveArea("url");
    void controller.save({ events: next });
  };
  const saveUrl = () => {
    const value = urlDraft.trim();
    if (value.length === 0) return;
    setUrlDraft("");
    setLastSaveArea("url");
    void controller.save({ barkUrl: value });
  };
  const clearUrl = () => {
    setUrlDraft("");
    setLastSaveArea("url");
    void controller.save({ clearBarkUrl: true });
  };
  const commitGroup = (draft) => {
    if (draft === null) return;
    const value = draft.trim();
    setGroupDraft(null);
    const current = controller.store.getSnapshot().settings?.group ?? settings.group;
    if (value === current) return;
    setLastSaveArea("content");
    void controller.save({ group: value });
  };
  const saveGroup = () => {
    if (skipGroupBlurRef.current) {
      skipGroupBlurRef.current = false;
      return;
    }
    commitGroup(groupDraft);
  };
  const commitBodyChars = (draft) => {
    if (draft === null) return;
    const parsed = parseBodyCharsDraft(draft);
    setBodyCharsDraft(null);
    const current = controller.store.getSnapshot().settings?.maxBodyChars ?? settings.maxBodyChars;
    if (parsed === null || parsed === current) return;
    setLastSaveArea("content");
    void controller.save({ maxBodyChars: parsed });
  };
  const saveBodyChars = () => {
    if (skipBodyBlurRef.current) {
      skipBodyBlurRef.current = false;
      return;
    }
    commitBodyChars(bodyCharsDraft);
  };
  const commitMinDuration = (draft) => {
    if (draft === null) return;
    const parsed = parseDurationDraft(draft);
    setMinDurationDraft(null);
    const current = controller.store.getSnapshot().settings?.minDurationSec ?? settings.minDurationSec;
    if (parsed === null || parsed === current) return;
    setLastSaveArea("filter");
    void controller.save({ minDurationSec: parsed });
  };
  const saveMinDuration = () => {
    if (skipDurationBlurRef.current) {
      skipDurationBlurRef.current = false;
      return;
    }
    commitMinDuration(minDurationDraft);
  };
  const commitSound = (draft) => {
    if (draft === null) return;
    const value = draft.trim();
    setSoundDraft(null);
    const current = controller.store.getSnapshot().settings?.sound ?? settings.sound;
    if (value === current) return;
    setLastSaveArea("content");
    void controller.save({ sound: value });
  };
  const saveSound = () => {
    if (skipSoundBlurRef.current) {
      skipSoundBlurRef.current = false;
      return;
    }
    commitSound(soundDraft);
  };
  const commitDshBaseUrl = (draft) => {
    if (draft === null) return;
    const value = draft.trim();
    setDshBaseUrlDraft(null);
    const current = controller.store.getSnapshot().settings?.dshBaseUrl ?? settings.dshBaseUrl;
    if (value === current) return;
    setLastSaveArea("content");
    void controller.save({ dshBaseUrl: value });
  };
  const saveDshBaseUrl = () => {
    if (skipBaseUrlBlurRef.current) {
      skipBaseUrlBlurRef.current = false;
      return;
    }
    commitDshBaseUrl(dshBaseUrlDraft);
  };
  const onTest = () => {
    const group2 = groupDraft !== null && groupDraft.trim().length > 0 ? groupDraft.trim() : settings.group;
    void controller.test(group2);
  };
  const delivery = snap.lastDelivery;
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: section, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: intro, children: t("intro") }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: group, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: check, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            type: "checkbox",
            checked: settings.enabled,
            onChange: (event) => {
              const next = event.target.checked;
              setLastSaveArea("url");
              void controller.save({ enabled: next });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: checkLabel, children: t("master") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("masterHint") })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: group, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: groupTitle, children: t("urlLabel") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: rowWide, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: input,
            type: "text",
            "aria-label": t("urlLabel"),
            placeholder: urlPlaceholder,
            value: urlDraft,
            onChange: (event) => setUrlDraft(event.target.value),
            onBlur: saveUrl,
            onKeyDown: (event) => {
              if (event.key === "Enter") saveUrl();
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: button, disabled: urlDraft.trim().length === 0 || snap.saving, onClick: saveUrl, children: t("urlSave") }),
        snap.urlConfigured ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: `${button} ${buttonDanger}`,
            disabled: snap.saving,
            onClick: clearUrl,
            children: t("urlClear")
          }
        ) : null,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("button", { type: "button", className: button, disabled: snap.testing || snap.saving, onClick: onTest, children: snap.testing ? t("testing") : t("test") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("urlHint") }),
      snap.testResult !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: snap.testResult.ok ? statusOk : statusError, role: "status", children: snap.testResult.ok ? t("testSent") : snap.testResult.message }) : null,
      delivery !== null ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: delivery.ok ? hint : statusError, children: delivery.ok ? t("lastDeliveryOk", { event: t(`event.${delivery.event}`), time: formatDeliveryTime(delivery.at) }) : t("lastDeliveryFail", {
        event: t(`event.${delivery.event}`),
        time: formatDeliveryTime(delivery.at),
        error: delivery.error ?? "?"
      }) }) : null,
      snap.saveError !== null && lastSaveArea === "url" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: statusError, role: "alert", children: t("saveFailed", { error: snap.saveError }) }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: group, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: groupTitle, children: t("eventsTitle") }),
      EVENT_KEYS.map((key) => /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: check, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("input", { type: "checkbox", checked: settings.events[key], onChange: () => toggleEvent(key) }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: checkLabel, children: t(`event.${key}`) })
      ] }, key))
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: group, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: groupTitle, children: t("filterTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: check, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            type: "checkbox",
            checked: settings.includeSubagents,
            onChange: (event) => {
              const next = event.target.checked;
              setLastSaveArea("filter");
              void controller.save({ includeSubagents: next });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: checkLabel, children: t("includeSubagents") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("includeSubagentsHint") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: row, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("minDurationSec") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: `${input} ${num}`,
            type: "text",
            inputMode: "numeric",
            "aria-label": t("minDurationSec"),
            placeholder: String(settings.minDurationSec),
            value: minDurationDraft ?? String(settings.minDurationSec),
            onChange: (event) => {
              skipDurationBlurRef.current = false;
              setMinDurationDraft(event.target.value);
            },
            onBlur: saveMinDuration,
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitMinDuration(minDurationDraft);
              } else if (event.key === "Escape") {
                skipDurationBlurRef.current = true;
                setMinDurationDraft(null);
                event.currentTarget.blur();
              }
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("minDurationHint") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: check, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            type: "checkbox",
            checked: settings.quietHoursEnabled,
            onChange: (event) => {
              const next = event.target.checked;
              setLastSaveArea("filter");
              void controller.save({ quietHoursEnabled: next });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: checkLabel, children: t("quietHours") })
      ] }),
      settings.quietHoursEnabled ? /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: rowWide, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("quietHoursStart") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: `${input} ${timeInput}`,
            type: "time",
            "aria-label": t("quietHoursStart"),
            value: settings.quietHoursStart,
            onChange: (event) => {
              const value = event.target.value;
              if (value.length === 0) return;
              setLastSaveArea("filter");
              void controller.save({ quietHoursStart: value });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("quietHoursEnd") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: `${input} ${timeInput}`,
            type: "time",
            "aria-label": t("quietHoursEnd"),
            value: settings.quietHoursEnd,
            onChange: (event) => {
              const value = event.target.value;
              if (value.length === 0) return;
              setLastSaveArea("filter");
              void controller.save({ quietHoursEnd: value });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("quietHoursMode") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "select",
          {
            className: select,
            "aria-label": t("quietHoursMode"),
            value: settings.quietHoursMode,
            onChange: (event) => {
              const value = event.target.value;
              setLastSaveArea("filter");
              void controller.save({ quietHoursMode: value });
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "passive", children: t("quietHoursModePassive") }),
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("option", { value: "mute", children: t("quietHoursModeMute") })
            ]
          }
        )
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("quietHoursHint") }),
      snap.saveError !== null && lastSaveArea === "filter" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: statusError, role: "alert", children: t("saveFailed", { error: snap.saveError }) }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: group, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: groupTitle, children: t("contentTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("label", { className: check, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            type: "checkbox",
            checked: settings.includeAssistantText,
            onChange: (event) => {
              const next = event.target.checked;
              setLastSaveArea("content");
              void controller.save({ includeAssistantText: next });
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: checkLabel, children: t("includeAssistant") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("includeAssistantHint") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: row, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("maxBodyChars") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: `${input} ${num}`,
            type: "text",
            inputMode: "numeric",
            "aria-label": t("maxBodyChars"),
            placeholder: String(settings.maxBodyChars),
            value: bodyCharsDraft ?? String(settings.maxBodyChars),
            onChange: (event) => {
              skipBodyBlurRef.current = false;
              setBodyCharsDraft(event.target.value);
            },
            onBlur: saveBodyChars,
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitBodyChars(bodyCharsDraft);
              } else if (event.key === "Escape") {
                skipBodyBlurRef.current = true;
                setBodyCharsDraft(null);
                event.currentTarget.blur();
              }
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: row, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("groupLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: input,
            type: "text",
            "aria-label": t("groupLabel"),
            placeholder: settings.group,
            value: groupDraft ?? settings.group,
            onChange: (event) => {
              skipGroupBlurRef.current = false;
              setGroupDraft(event.target.value);
            },
            onBlur: saveGroup,
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitGroup(groupDraft);
              } else if (event.key === "Escape") {
                skipGroupBlurRef.current = true;
                setGroupDraft(null);
                event.currentTarget.blur();
              }
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("groupHint") }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: row, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("soundLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: input,
            type: "text",
            "aria-label": t("soundLabel"),
            placeholder: t("soundPlaceholder"),
            value: soundDraft ?? settings.sound,
            onChange: (event) => {
              skipSoundBlurRef.current = false;
              setSoundDraft(event.target.value);
            },
            onBlur: saveSound,
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitSound(soundDraft);
              } else if (event.key === "Escape") {
                skipSoundBlurRef.current = true;
                setSoundDraft(null);
                event.currentTarget.blur();
              }
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: row, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: label, children: t("dshBaseUrlLabel") }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "input",
          {
            className: input,
            type: "text",
            "aria-label": t("dshBaseUrlLabel"),
            placeholder: t("dshBaseUrlPlaceholder"),
            value: dshBaseUrlDraft ?? settings.dshBaseUrl,
            onChange: (event) => {
              skipBaseUrlBlurRef.current = false;
              setDshBaseUrlDraft(event.target.value);
            },
            onBlur: saveDshBaseUrl,
            onKeyDown: (event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitDshBaseUrl(dshBaseUrlDraft);
              } else if (event.key === "Escape") {
                skipBaseUrlBlurRef.current = true;
                setDshBaseUrlDraft(null);
                event.currentTarget.blur();
              }
            }
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: hint, children: t("dshBaseUrlHint") }),
      snap.saveError !== null && lastSaveArea === "content" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("p", { className: statusError, role: "alert", children: t("saveFailed", { error: snap.saveError }) }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("a", { className: repositoryLink, href: "https://github.com/Finb/Bark", target: "_blank", rel: "noopener noreferrer", children: t("repository") })
  ] });
}

// src/client/locales.ts
var zh = {
  "nav": "Bark \u901A\u77E5",
  "repository": "Bark \u5F00\u6E90\u4ED3\u5E93 \u2197",
  "intro": "DSH Host \u5728\u56DE\u5408\u7ED3\u675F\u3001\u7B49\u5F85\u56DE\u7B54\u3001\u7B49\u5F85\u6388\u6743\u7B49\u4E8B\u4EF6\u53D1\u751F\u65F6\uFF0C\u901A\u8FC7 Bark Server \u63A8\u9001\u5230 iPhone\u3002\u6D4F\u89C8\u5668\u5173\u6389\u4E5F\u4E0D\u5F71\u54CD\u3002",
  "loading": "\u52A0\u8F7D\u4E2D\u2026",
  "loadError": "\u8BBE\u7F6E\u52A0\u8F7D\u5931\u8D25\uFF1A{error}",
  "master": "\u542F\u7528 Bark \u901A\u77E5",
  "masterHint": "\u5173\u95ED\u540E\u4E0D\u518D\u53D1\u9001\u4EFB\u4F55\u63A8\u9001\u3002",
  "urlLabel": "Bark \u63A8\u9001\u5730\u5740",
  "urlPlaceholder": "https://api.day.app/xxxxxxxx",
  "urlHint": "\u53EA\u586B\u57FA\u7840\u63A8\u9001\u5730\u5740\uFF08\u5982 https://api.day.app/xxxxxxxx\uFF09\uFF0C\u4E0D\u8981\u7C98\u8D34 curl \u547D\u4EE4\u6216\u5E26 /\u6807\u9898/\u5185\u5BB9 \u7684 GET \u94FE\u63A5\u3002\u5B98\u65B9 Bark \u6216\u81EA\u5EFA\u670D\u52A1\u5747\u53EF\uFF1B\u5730\u5740\u4E0D\u4F1A\u56DE\u663E\uFF0C\u4EC5\u663E\u793A\u8131\u654F\u72B6\u6001\u3002",
  "urlConfigured": "\u5DF2\u914D\u7F6E\uFF1A{masked}",
  "urlUnconfigured": "\u672A\u914D\u7F6E",
  "urlSave": "\u4FDD\u5B58\u5730\u5740",
  "urlClear": "\u6E05\u9664\u5730\u5740",
  "eventsTitle": "\u901A\u77E5\u4E8B\u4EF6",
  "filterTitle": "\u8FC7\u6EE4\u4E0E\u514D\u6253\u6270",
  "includeSubagents": "\u5305\u542B\u5B50\u4F1A\u8BDD\uFF08Subagent\uFF09\u901A\u77E5",
  "includeSubagentsHint": "\u9ED8\u8BA4\u4EC5\u63A8\u9001\u4E3B\u4F1A\u8BDD\u4E0E\u5206\u652F\u4F1A\u8BDD\uFF0C\u907F\u514D\u591A\u5B50\u4EE3\u7406\u5E76\u53D1\u5237\u5C4F\u3002",
  "minDurationSec": "\u6700\u5C0F\u5B8C\u6210\u8017\u65F6\uFF08\u79D2\uFF09",
  "minDurationHint": "\u8017\u65F6\u77ED\u4E8E\u8BE5\u503C\u7684\u300C\u4EFB\u52A1\u5B8C\u6210 / \u5DF2\u4E2D\u6B62\u300D\u4E0D\u63A8\u9001\uFF1B0 \u8868\u793A\u4E0D\u9650\u5236\u3002\u9519\u8BEF\u3001\u6388\u6743\u3001\u63D0\u95EE\u7C7B\u901A\u77E5\u59CB\u7EC8\u63A8\u9001\u3002",
  "quietHours": "\u542F\u7528\u514D\u6253\u6270\u65F6\u6BB5",
  "quietHoursStart": "\u5F00\u59CB",
  "quietHoursEnd": "\u7ED3\u675F",
  "quietHoursMode": "\u514D\u6253\u6270\u884C\u4E3A",
  "quietHoursModePassive": "\u9759\u9ED8\u63A8\u9001\uFF08\u4E0D\u54CD\u94C3\u4E0D\u4EAE\u5C4F\uFF09",
  "quietHoursModeMute": "\u5B8C\u5168\u9759\u97F3\uFF08\u8DF3\u8FC7\u63A8\u9001\uFF09",
  "quietHoursHint": "\u6309 Host \u672C\u673A\u65F6\u95F4\u5224\u5B9A\uFF0C\u652F\u6301\u8DE8\u5348\u591C\u65F6\u6BB5\uFF08\u5982 23:00 \u2192 08:00\uFF09\u3002",
  "contentTitle": "\u901A\u77E5\u5185\u5BB9\u4E0E\u8DF3\u8F6C",
  "includeAssistant": "\u9644\u5E26 AI \u6700\u540E\u4E00\u6BB5\u56DE\u590D",
  "includeAssistantHint": "\u4EFB\u52A1\u5B8C\u6210\u7C7B\u901A\u77E5\u9644\u5E26\u6A21\u578B\u6700\u540E\u4E00\u6BB5\u56DE\u590D\u3002",
  "maxBodyChars": "\u6700\u5927\u5185\u5BB9\u957F\u5EA6",
  "groupLabel": "Bark Group",
  "groupHint": "\u540C\u4E00 Group \u7684\u63A8\u9001\u5728\u624B\u673A\u4E0A\u805A\u5408\uFF0C\u7559\u7A7A\u5219\u4E0D\u5206\u7EC4\u3002",
  "soundLabel": "Bark \u94C3\u58F0",
  "soundPlaceholder": "\u7559\u7A7A\u4F7F\u7528\u8BBE\u5907\u9ED8\u8BA4\uFF0C\u5982 minuet / bell / calypso",
  "dshBaseUrlLabel": "DSH \u8DF3\u8F6C\u57FA\u5740",
  "dshBaseUrlPlaceholder": "\u53EF\u9009\uFF0C\u5982 https://dsh.example.com",
  "dshBaseUrlHint": "\u914D\u7F6E\u540E\uFF0C\u70B9\u51FB iPhone \u4E0A\u7684 Bark \u901A\u77E5\u4F1A\u9644\u5E26\u94FE\u63A5\u76F4\u8FBE\u5BF9\u5E94\u4F1A\u8BDD\u3002",
  "test": "\u6D4B\u8BD5\u63A8\u9001",
  "testing": "\u53D1\u9001\u4E2D\u2026",
  "testSent": "\u6D4B\u8BD5\u63A8\u9001\u5DF2\u53D1\u9001",
  "lastDeliveryOk": "\u6700\u8FD1\u63A8\u9001\uFF1A{event} \xB7 {time}\uFF08\u6210\u529F\uFF09",
  "lastDeliveryFail": "\u6700\u8FD1\u63A8\u9001\uFF1A{event} \xB7 {time}\uFF08\u5931\u8D25\uFF1A{error}\uFF09",
  "saving": "\u4FDD\u5B58\u4E2D\u2026",
  "saveFailed": "\u4FDD\u5B58\u5931\u8D25\uFF1A{error}",
  "event.test": "\u6D4B\u8BD5\u63A8\u9001",
  "event.completed": "\u4EFB\u52A1\u5B8C\u6210",
  "event.error": "\u6267\u884C\u9519\u8BEF",
  "event.blocked": "\u6267\u884C\u88AB\u963B\u585E",
  "event.aborted": "\u624B\u52A8\u4E2D\u6B62",
  "event.maxTokens": "Token \u8FBE\u5230\u4E0A\u9650",
  "event.interrupted": "\u5F02\u5E38\u4E2D\u65AD",
  "event.question": "\u7B49\u5F85\u6211\u56DE\u7B54",
  "event.approval": "\u7B49\u5F85\u6388\u6743",
  "event.planReview": "\u7B49\u5F85\u8BA1\u5212\u786E\u8BA4"
};
var en = {
  "nav": "Bark notifications",
  "repository": "Bark source on GitHub \u2197",
  "intro": "The DSH Host pushes to your iPhone through a Bark server when turns end, the agent waits for your answer, or an approval is requested \u2014 even with the browser closed.",
  "loading": "Loading\u2026",
  "loadError": "Failed to load settings: {error}",
  "master": "Enable Bark notifications",
  "masterHint": "When off, nothing is pushed.",
  "urlLabel": "Bark push endpoint",
  "urlPlaceholder": "https://api.day.app/xxxxxxxx",
  "urlHint": "Base endpoint only (e.g. https://api.day.app/xxxxxxxx) \u2014 do NOT paste a curl command or a GET link with /title/body. Official Bark or a self-hosted server. The value is never shown back; only a masked status is.",
  "urlConfigured": "Configured: {masked}",
  "urlUnconfigured": "Not configured",
  "urlSave": "Save endpoint",
  "urlClear": "Clear",
  "eventsTitle": "Notification events",
  "filterTitle": "Filtering & quiet hours",
  "includeSubagents": "Include subagent notifications",
  "includeSubagentsHint": "Only top-level and side sessions notify by default to avoid subagent spam.",
  "minDurationSec": "Min turn duration (sec)",
  "minDurationHint": "Skip completed/aborted pushes shorter than this (0 = disabled). Errors, approvals, and questions always push.",
  "quietHours": "Enable quiet hours",
  "quietHoursStart": "From",
  "quietHoursEnd": "To",
  "quietHoursMode": "Quiet mode",
  "quietHoursModePassive": "Passive (silent, no wake)",
  "quietHoursModeMute": "Mute (skip pushing)",
  "quietHoursHint": "Evaluated in Host local time; overnight ranges like 23:00 \u2192 08:00 are supported.",
  "contentTitle": "Notification content & actions",
  "includeAssistant": "Include the AI's last reply",
  "includeAssistantHint": "Turn-end notifications append the model's last reply.",
  "maxBodyChars": "Max body length",
  "groupLabel": "Bark group",
  "groupHint": "Pushes sharing a group aggregate on the phone. Leave blank for no group.",
  "soundLabel": "Bark sound",
  "soundPlaceholder": "Device default when empty, e.g. minuet / bell / calypso",
  "dshBaseUrlLabel": "DSH Web base URL",
  "dshBaseUrlPlaceholder": "Optional, e.g. https://dsh.example.com",
  "dshBaseUrlHint": "When set, tapping a Bark notification opens the corresponding session.",
  "test": "Send test push",
  "testing": "Sending\u2026",
  "testSent": "Test push sent",
  "lastDeliveryOk": "Last push: {event} \xB7 {time} (OK)",
  "lastDeliveryFail": "Last push: {event} \xB7 {time} (Failed: {error})",
  "saving": "Saving\u2026",
  "saveFailed": "Failed to save: {error}",
  "event.test": "Test push",
  "event.completed": "Task completed",
  "event.error": "Execution error",
  "event.blocked": "Blocked",
  "event.aborted": "Aborted",
  "event.maxTokens": "Token limit reached",
  "event.interrupted": "Interrupted",
  "event.question": "Waiting for my answer",
  "event.approval": "Waiting for approval",
  "event.planReview": "Plan review"
};

// src/client/index.ts
var NS = "bark-notify";
var EVENT_KEYS = [
  "completed",
  "error",
  "blocked",
  "aborted",
  "maxTokens",
  "interrupted",
  "question",
  "approval",
  "planReview"
];
var inject = ["slots", "locale", "remote"];
var BarkSectionController = class {
  constructor(namespace, mounted) {
    this.namespace = namespace;
    this.mounted = mounted;
    void this.load();
  }
  namespace;
  mounted;
  store = (0, import_dsh_client_store.createSnapshotStore)({
    status: "loading",
    settings: null,
    urlConfigured: false,
    urlMasked: "",
    lastDelivery: null,
    saveError: null,
    saving: false,
    testing: false,
    testResult: null
  });
  queue = Promise.resolve();
  pendingSaves = 0;
  async fetchIntoStore(preserveError) {
    try {
      await this.mounted;
      const result = await this.namespace.get();
      if (!result.ok) throw new Error(result.error.message);
      const value = result.value;
      this.store.update((draft) => {
        draft.status = "ready";
        draft.settings = value.settings;
        draft.urlConfigured = value.status.configured;
        draft.urlMasked = value.status.masked;
        draft.lastDelivery = value.status.lastDelivery ?? null;
        if (!preserveError) draft.saveError = null;
      });
    } catch (error) {
      if (preserveError) return;
      const message = error instanceof Error ? error.message : String(error);
      this.store.update((draft) => {
        if (draft.settings === null) draft.status = "error";
        draft.saveError = message;
      });
    }
  }
  async load() {
    const task = this.queue.then(async () => {
      if (this.pendingSaves > 0) return;
      await this.fetchIntoStore(false);
    });
    this.queue = task.catch(() => {
    });
    return task;
  }
  async save(patch) {
    this.pendingSaves += 1;
    this.store.update((draft) => {
      draft.saving = true;
      draft.saveError = null;
      if (patch.clearBarkUrl === true) {
        draft.urlConfigured = false;
        draft.urlMasked = "";
      }
      if (draft.settings !== null) {
        const next = { ...draft.settings };
        if (patch.enabled !== void 0) next.enabled = patch.enabled;
        if (patch.events !== void 0) next.events = { ...next.events, ...patch.events };
        if (patch.includeAssistantText !== void 0) next.includeAssistantText = patch.includeAssistantText;
        if (patch.maxBodyChars !== void 0) next.maxBodyChars = patch.maxBodyChars;
        if (patch.group !== void 0) next.group = patch.group;
        if (patch.includeSubagents !== void 0) next.includeSubagents = patch.includeSubagents;
        if (patch.sound !== void 0) next.sound = patch.sound;
        if (patch.dshBaseUrl !== void 0) next.dshBaseUrl = patch.dshBaseUrl;
        if (patch.minDurationSec !== void 0) next.minDurationSec = patch.minDurationSec;
        if (patch.quietHoursEnabled !== void 0) next.quietHoursEnabled = patch.quietHoursEnabled;
        if (patch.quietHoursStart !== void 0) next.quietHoursStart = patch.quietHoursStart;
        if (patch.quietHoursEnd !== void 0) next.quietHoursEnd = patch.quietHoursEnd;
        if (patch.quietHoursMode !== void 0) next.quietHoursMode = patch.quietHoursMode;
        draft.settings = next;
      }
    });
    const task = this.queue.then(async () => {
      try {
        await this.mounted;
        const result = await this.namespace.set(patch);
        if (!result.ok) throw new Error(result.error.message);
        if (this.pendingSaves === 1) {
          await this.fetchIntoStore(false);
        }
      } catch (error) {
        this.store.update((draft) => {
          draft.saveError = error instanceof Error ? error.message : String(error);
        });
        if (this.pendingSaves === 1) {
          await this.fetchIntoStore(true);
        }
      } finally {
        this.pendingSaves -= 1;
        if (this.pendingSaves === 0) {
          this.store.update((draft) => {
            draft.saving = false;
          });
        }
      }
    });
    this.queue = task.catch(() => {
    });
    return task;
  }
  async test(group2) {
    this.store.update((draft) => {
      draft.testing = true;
      draft.testResult = null;
    });
    try {
      await this.mounted;
      const result = await this.namespace.test(group2);
      if (!result.ok) throw new Error(result.error.message);
      this.store.update((draft) => {
        draft.testResult = { ok: true, message: "sent" };
      });
    } catch (error) {
      this.store.update((draft) => {
        draft.testResult = { ok: false, message: error instanceof Error ? error.message : String(error) };
      });
    } finally {
      this.store.update((draft) => {
        draft.testing = false;
      });
      void this.load();
    }
  }
};
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), "dsh-notify-bark: dictionaries");
  const mounted = ctx.remote.$mount(barkRemote);
  ctx.inject(["slots", "locale", "remote", "remote.barkNotify"], (scope) => {
    const controller = new BarkSectionController(scope.get("remote.barkNotify"), mounted);
    const bound = scope.locale.bind(NS);
    const t = (key, params) => bound(key, params);
    const injected = () => ({ controller, t, hooks: { snapshot: controller.store } });
    scope.slots.inject("settings.section", () => scope.slots.register({
      name: "settings.section",
      id: "bark-notify",
      order: 40,
      label: () => t("nav"),
      inject: injected
    }, BarkSettingsSection));
    scope.slots.inject("settings.section.icon", () => scope.slots.register({
      name: "settings.section.icon",
      id: "bark-notify"
    }, BarkSectionIcon));
  });
}

    return module.exports;
  },
});
