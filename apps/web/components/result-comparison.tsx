import { Download } from "lucide-react";

export function ResultComparison({
  beforeUrl,
  afterUrl,
}: {
  beforeUrl: string;
  afterUrl: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
      <div className="grid grid-cols-2">
        <figure className="relative border-r border-white">
          <img src={beforeUrl} alt="试穿前的人物照片" className="h-64 w-full object-cover" />
          <figcaption className="absolute left-2 top-2 rounded-full bg-black/55 px-2 py-1 text-[10px] text-white backdrop-blur">试穿前</figcaption>
        </figure>
        <figure className="relative">
          <img src={afterUrl} alt="AI 试穿后的效果" className="h-64 w-full object-cover" />
          <figcaption className="absolute left-2 top-2 rounded-full bg-[#6d4aff]/90 px-2 py-1 text-[10px] text-white backdrop-blur">AI 试穿</figcaption>
        </figure>
      </div>
      <a href={afterUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between p-3 text-xs text-slate-600 hover:text-[#6d4aff]">
        打开并保存高清结果
        <Download size={14} />
      </a>
    </div>
  );
}
