export const inputCls = "h-10 rounded-[10px] border border-line bg-white px-3 text-[14px] outline-none focus:border-accent";
export const cardCls = "rounded-[20px] bg-surface p-6";

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-[34px] leading-[1.1] font-bold tracking-[-0.03em]">{title}</h1>
      {sub && <p className="mt-2 text-[15px] text-muted">{sub}</p>}
    </div>
  );
}

export function Table({ head, children, min = 720 }: { head: string[]; children: React.ReactNode; min?: number }) {
  return (
    <div className="overflow-x-auto rounded-[20px] bg-surface">
      <table className="w-full border-collapse text-[14px]" style={{ minWidth: min }}>
        <thead>
          <tr className="text-left text-[12px] text-muted">
            {head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const td = "border-t border-line-2 px-4 py-3 align-top";
