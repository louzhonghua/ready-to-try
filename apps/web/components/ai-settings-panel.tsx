"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  PlugZap,
  ShieldCheck,
  Shirt,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AICapability,
  AIProviderConfig,
  AIProviderPreset,
} from "@ready-to-try/contracts";
import { api } from "@/lib/api";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfigured: (configs: AIProviderConfig[]) => void;
};

const capabilityCopy: Record<AICapability, { title: string; detail: string }> = {
  try_on: {
    title: "虚拟试衣",
    detail: "把服装准确地穿到人物照片上",
  },
  avatar_3d: {
    title: "3D 数字人",
    detail: "把人物照片转换为可旋转 GLB",
  },
};

export function AISettingsPanel({ open, onClose, onConfigured }: Props) {
  const [capability, setCapability] = useState<AICapability>("try_on");
  const [providers, setProviders] = useState<AIProviderPreset[]>([]);
  const [configs, setConfigs] = useState<AIProviderConfig[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [model, setModel] = useState("");
  const [busy, setBusy] = useState<"loading" | "testing" | "saving" | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!open) return;
    setBusy("loading");
    Promise.all([api.providers(), api.configs()])
      .then(([providerItems, configItems]) => {
        setProviders(providerItems);
        setConfigs(configItems);
        onConfigured(configItems);
        const active = configItems.find((item) => item.capability === capability && item.active);
        const fallback = providerItems.find((item) => item.capability === capability && item.recommended)
          || providerItems.find((item) => item.capability === capability);
        selectProvider(active?.providerId || fallback?.id || "", providerItems, configItems, capability);
      })
      .catch((error) => setMessage({ type: "error", text: error instanceof Error ? error.message : "加载配置失败。" }))
      .finally(() => setBusy(null));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const available = useMemo(
    () => providers.filter((provider) => provider.capability === capability),
    [providers, capability],
  );
  const selected = providers.find(
    (provider) => provider.id === selectedId && provider.capability === capability,
  );
  const existing = configs.find(
    (config) => config.capability === capability && config.providerId === selectedId,
  );

  function selectProvider(
    providerId: string,
    providerItems = providers,
    configItems = configs,
    selectedCapability = capability,
  ) {
    const provider = providerItems.find(
      (item) => item.id === providerId && item.capability === selectedCapability,
    );
    if (!provider) return;
    const saved = configItems.find(
      (item) => item.capability === selectedCapability && item.providerId === providerId,
    );
    setSelectedId(providerId);
    setApiKey("");
    setBaseUrl(saved?.baseUrl || provider.defaultBaseUrl);
    setModel(saved?.model || provider.defaultModel);
    setMessage(null);
  }

  function switchCapability(next: AICapability) {
    setCapability(next);
    const active = configs.find((item) => item.capability === next && item.active);
    const fallback = providers.find((item) => item.capability === next && item.recommended)
      || providers.find((item) => item.capability === next);
    selectProvider(active?.providerId || fallback?.id || "", providers, configs, next);
  }

  async function test() {
    if (!selected) return;
    setBusy("testing");
    setMessage(null);
    try {
      const result = await api.testConfig({
        configId: existing?.id,
        capability,
        providerId: selected.id,
        apiKey: apiKey || undefined,
        baseUrl,
        model,
      });
      setMessage({
        type: "ok",
        text: result.models.length
          ? `连接成功，可用信息：${result.models.slice(0, 3).join("、")}`
          : "连接成功，API Key 可用。",
      });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "连接失败。" });
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!selected) return;
    setBusy("saving");
    setMessage(null);
    try {
      await api.saveConfig({
        capability,
        providerId: selected.id,
        apiKey: apiKey || undefined,
        baseUrl,
        model,
        label: selected.name,
      });
      const refreshed = await api.configs();
      setConfigs(refreshed);
      onConfigured(refreshed);
      setApiKey("");
      setMessage({ type: "ok", text: `${capabilityCopy[capability].title}服务已保存并启用。` });
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "保存失败。" });
    } finally {
      setBusy(null);
    }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#17132a]/35 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="AI 设置">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="关闭 AI 设置" />
      <section className="relative z-10 h-full w-full max-w-2xl overflow-y-auto bg-[#fbfaff] shadow-2xl">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-[#fbfaff]/95 px-6 py-5 backdrop-blur">
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold text-[#6d4aff]">
              <Sparkles size={16} /> AI 能力中心
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">配置你的生成服务</h2>
          </div>
          <button onClick={onClose} className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:text-slate-900" aria-label="关闭">
            <X size={19} />
          </button>
        </header>

        <div className="space-y-7 p-6">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-medium"><ShieldCheck size={17} /> API Key 安全说明</div>
            <p className="mt-1.5 leading-6 text-emerald-800">密钥会在服务端加密后保存，浏览器无法再次读取明文；所有模型调用均由本站服务端发起。</p>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">1 · 选择能力</p>
            <div className="grid grid-cols-2 gap-3">
              {(["try_on", "avatar_3d"] as AICapability[]).map((item) => {
                const configured = configs.some((config) => config.capability === item && config.active);
                const active = capability === item;
                return (
                  <button key={item} onClick={() => switchCapability(item)} className={`rounded-2xl border p-4 text-left transition ${active ? "border-[#6d4aff] bg-[#f3f0ff] shadow-sm" : "border-slate-200 bg-white hover:border-[#b8aaff]"}`}>
                    <span className="flex items-center justify-between">
                      {item === "try_on" ? <Shirt className="text-[#6d4aff]" /> : <Box className="text-[#6d4aff]" />}
                      {configured && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-medium text-emerald-700"><Check size={11} />已配置</span>}
                    </span>
                    <span className="mt-3 block text-sm font-semibold">{capabilityCopy[item].title}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-500">{capabilityCopy[item].detail}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">2 · 选择服务商</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {available.map((provider) => {
                const configured = configs.some((config) => config.providerId === provider.id && config.capability === capability);
                const active = provider.id === selectedId;
                return (
                  <button key={provider.id} onClick={() => selectProvider(provider.id)} className={`rounded-2xl border p-4 text-left transition ${active ? "border-[#6d4aff] bg-white ring-2 ring-[#6d4aff]/10" : "border-slate-200 bg-white hover:border-[#b8aaff]"}`}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{provider.name}</span>
                      <span className="flex gap-1">
                        {provider.recommended && <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700">推荐</span>}
                        {configured && <CheckCircle2 size={17} className="text-emerald-500" />}
                      </span>
                    </span>
                    <span className="mt-2 block text-xs leading-5 text-slate-500">{provider.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {selected && (
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">3 · 填写连接信息</p>
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
                <label className="block">
                  <span className="mb-2 flex items-center justify-between text-sm font-medium">
                    <span className="flex items-center gap-2"><KeyRound size={15} />API Key</span>
                    {existing?.hasApiKey && <span className="text-xs font-normal text-emerald-600">已保存 {existing.apiKeyHint}</span>}
                  </span>
                  <span className="relative block">
                    <input
                      type={showKey ? "text" : "password"}
                      value={apiKey}
                      onChange={(event) => setApiKey(event.target.value)}
                      placeholder={existing?.hasApiKey ? "留空则继续使用已保存密钥" : "粘贴服务商提供的 API Key"}
                      autoComplete="off"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 pr-11 text-sm outline-none transition focus:border-[#6d4aff] focus:bg-white"
                    />
                    <button type="button" onClick={() => setShowKey((value) => !value)} className="absolute right-3 top-3 text-slate-400" aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}>
                      {showKey ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </span>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium">模型</span>
                  <select
                    value={selected.models.some((item) => item.id === model) ? model : "custom"}
                    onChange={(event) => {
                      const value = event.target.value;
                      setModel(value === "custom" ? "" : value);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-[#6d4aff]"
                  >
                    {selected.models.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.description}</option>)}
                    {!selected.models.some((item) => item.id === "custom") && <option value="custom">自定义模型 ID</option>}
                  </select>
                  {(!selected.models.some((item) => item.id === model) || selected.models.some((item) => item.id === "custom")) && (
                    <input value={model} onChange={(event) => setModel(event.target.value)} placeholder="输入模型 ID" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#6d4aff]" />
                  )}
                </label>

                {selected.supportsCustomBaseUrl && (
                  <label className="block">
                    <span className="mb-2 block text-sm font-medium">API 地址</span>
                    <input value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} placeholder="https://api.example.com/v1" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm outline-none focus:border-[#6d4aff]" />
                  </label>
                )}

                {message && (
                  <div className={`rounded-xl px-3 py-2.5 text-sm ${message.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                    {message.text}
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <button disabled={Boolean(busy)} onClick={() => void test()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#6d4aff] px-4 py-3 text-sm font-medium text-[#6d4aff] disabled:opacity-50">
                    {busy === "testing" ? <LoaderCircle size={16} className="animate-spin" /> : <PlugZap size={16} />}测试连接
                  </button>
                  <button disabled={Boolean(busy)} onClick={() => void save()} className="inline-flex flex-[1.2] items-center justify-center gap-2 rounded-xl bg-[#6d4aff] px-4 py-3 text-sm font-medium text-white hover:bg-[#5b3ee2] disabled:opacity-50">
                    {busy === "saving" ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}保存并启用
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
