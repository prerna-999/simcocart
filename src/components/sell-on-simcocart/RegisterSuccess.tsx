import { useRouter } from "next/router";

type Props = { name: string; plan: string; mobile: string; onClose: () => void };

const COLORS = ["#5293F7", "#F35C66", "#FFC107", "#22C55E", "#A855F7"];

export default function RegisterSuccess({ name, plan, mobile, onClose }: Props) {
  const router = useRouter();
  const done = () => {
    try {
      localStorage.setItem("seller-request", JSON.stringify({ name, plan, mobile }));
    } catch {}
    onClose();
    router.push("/seller-status");
  };
  return (
    <div className="rs" role="status">
      {Array.from({ length: 30 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className="rs-bit"
          style={{ left: (i * 37) % 100 + "%", background: COLORS[i % COLORS.length], animationDelay: (i % 8) * 0.1 + "s" }}
        />
      ))}
      <div className="rs-tick">
        <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden>
          <path d="M10 25l10 10 19-21" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <h3 className="fw-bold">Congratulations, {name.trim().split(" ")[0]}! 🎉</h3>
      <p className="mb-0">
        Your request for the <strong>{plan}</strong> plan has been sent. Your selling journey starts here.
      </p>
      <ol className="rs-steps">
        <li className="on">Request sent</li>
        <li><b aria-hidden></b>Approval pending</li>
        <li><b aria-hidden></b>Start selling</li>
      </ol>
      <p className="text-muted mt-30 mb-30">We will contact you on <strong>{mobile}</strong>.</p>
      <button type="button" className="rs-btn" onClick={done}>Done</button>
    </div>
  );
}
