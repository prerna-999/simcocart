import { useState, type ChangeEvent, type FormEvent } from "react";
import { Modal } from "react-bootstrap";
import RegisterSuccess from "./RegisterSuccess";
import { useSellerCategories } from "@/lib/sellerCategories";

// Falls back to the local test API (src/pages/api/seller-register.ts) during `npm run dev`.
const API =
  process.env.NEXT_PUBLIC_SELLER_REGISTER_URL?.trim() ||
  (process.env.NODE_ENV !== "production" ? "/api/seller-register" : undefined);
const STEPS = ["Register", "List products", "Get orders"];
const PLANS = ["Starter", "Growth", "Enterprise"];

type Field = { name: string; label: string; pattern: RegExp; error: string; type?: string; max?: number; upper?: boolean };
const any = /\S{2,}/;
const pin = /^[1-9]\d{5}$/;

const FIELDS: Field[][] = [
  [
    { name: "owner", label: "Your name", pattern: any, error: "Enter your name." },
    { name: "business", label: "Business name", pattern: any, error: "Enter your business name." },
    { name: "mobile", label: "Mobile number", pattern: /^[6-9]\d{9}$/, error: "Enter a 10-digit mobile number.", type: "tel", max: 10 },
    { name: "email", label: "Email", pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, error: "Enter a valid email.", type: "email" },
    { name: "gstin", label: "GSTIN", pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, error: "Enter a valid 15-character GSTIN.", max: 15, upper: true },
  ],
  [],
  [
    { name: "address", label: "Address", pattern: /\S.{8,}/, error: "Enter the full address." },
    { name: "city", label: "City", pattern: any, error: "Enter your city." },
    { name: "pincode", label: "PIN code", pattern: pin, error: "Enter a 6-digit PIN code.", max: 6 },
  ],
];

const COUNTS = ["1–50", "51–500", "500+"];

// Text box with an Add button, used for new categories and subcategories.
function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const [text, setText] = useState("");
  const add = () => {
    const name = text.trim();
    if (name.length < 2) return;
    onAdd(name);
    setText("");
  };
  return (
    <div className="input-group input-group-sm mt-2">
      <input
        className="form-control"
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={50}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
      />
      <button type="button" className="btn btn-outline-primary" onClick={add}>Add</button>
    </div>
  );
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export default function SellerRegisterModal({ plan: initialPlan, onClose }: { plan: string; onClose: () => void }) {
  const categories = useSellerCategories();
  const [step, setStep] = useState(0);
  const [plan, setPlan] = useState(initialPlan);
  const [values, setValues] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [subs, setSubs] = useState<string[]>([]);
  const [newSubs, setNewSubs] = useState<{ category: string; name: string }[]>([]);
  const [newCats, setNewCats] = useState<{ name: string; subcategories: string[] }[]>([]);
  const [brand, setBrand] = useState("");
  const [count, setCount] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const change = (field: Field) => (e: ChangeEvent<HTMLInputElement>) => {
    const value = field.upper ? e.target.value.toUpperCase() : e.target.value;
    setValues((v) => ({ ...v, [field.name]: value }));
    setErrors((v) => ({ ...v, [field.name]: "" }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const found: Record<string, string> = {};
    FIELDS[step].forEach((f) => {
      const value = (values[f.name] ?? "").trim();
      if (!f.pattern.test(value)) found[f.name] = f.error;
    });
    if (step === 1) {
      if (!picked.length && !newCats.length) found.categories = "Select or add at least one category.";
      picked.forEach((c) => {
        if (!subs.some((x) => x.startsWith(c + "/")) && !newSubs.some((x) => x.category === c)) found["sub-" + c] = "Select or add a subcategory.";
      });
      newCats.forEach((c) => {
        if (!c.subcategories.length) found["new-" + c.name] = "Add a subcategory.";
      });
      if (!count) found.count = "Select the number of products.";
    }
    setErrors(found);
    setStatus("");
    if (Object.keys(found).length) return;
    if (step < STEPS.length - 1) return setStep(step + 1);

    if (!API) return setStatus("Online registration is not set up yet. Please try again later.");
    setBusy(true);
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          plan,
          categories: picked, // category slugs
          subcategories: subs.filter((s) => picked.includes(s.split("/")[0])), // "category/subcategory" slugs
          newSubcategories: newSubs.filter((x) => picked.includes(x.category)),
          newCategories: newCats,
          brand: brand.trim(),
          productCount: count,
        }),
      });
      if (!response.ok) throw new Error();
      setDone(true);
    } catch {
      setStatus("Could not send your registration. Please try again.");
    }
    setBusy(false);
  };

  return (
    <Modal show onHide={onClose} size="lg" centered fullscreen="sm-down" backdrop="static" aria-labelledby="seller-title">
      <Modal.Header closeButton>
        <Modal.Title id="seller-title">Register as a seller</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {done ? (
          <RegisterSuccess name={values.owner} plan={plan} mobile={values.mobile} onClose={onClose} />
        ) : (
          <form onSubmit={submit} noValidate>
            <ol className="d-flex list-unstyled text-center mb-4">
              {STEPS.map((title, i) => (
                <li key={title} className="flex-fill" style={{ flexBasis: 0 }} aria-current={i === step ? "step" : undefined}>
                  <span
                    className={"d-inline-flex align-items-center justify-content-center rounded-circle border border-2 border-primary fw-bold " + (i <= step ? "bg-primary text-white" : "text-primary")}
                    style={{ width: 40, height: 40 }}
                  >
                    {i + 1}
                  </span>
                  <small className="d-block mt-1">{title}</small>
                </li>
              ))}
            </ol>

            {step === 1 && (
              <>
                <label className="form-label" htmlFor="seller-plan">Plan you want (starts after our approval)</label>
                <select id="seller-plan" className="form-select mb-3" value={plan} onChange={(e) => setPlan(e.target.value)}>
                  {PLANS.map((p) => <option key={p}>{p}</option>)}
                </select>
                <fieldset className="mb-3">
                  <legend className="fs-6">What do you want to sell?</legend>
                  <div className="row row-cols-1 row-cols-sm-3 g-2">
                    {!categories.length && <p className="col">Loading categories…</p>}
                    {categories.map(({ slug: c, name }) => (
                      <label className="col form-check ps-4" key={c}>
                        <input
                          type="checkbox"
                          className="form-check-input me-2"
                          checked={picked.includes(c)}
                          onChange={() => {
                            setPicked((list) => (list.includes(c) ? list.filter((x) => x !== c) : [...list, c]));
                            setErrors((v) => ({ ...v, categories: "" }));
                          }}
                        />
                        {name}
                      </label>
                    ))}
                  </div>
                </fieldset>

                {categories.filter((c) => picked.includes(c.slug)).map((c) => (
                  <fieldset className="mb-3" key={c.slug}>
                    <legend className="fs-6 fw-semibold">{c.name} subcategories</legend>
                    <div className="d-flex flex-wrap column-gap-4 row-gap-2">
                      {c.subcategories.map((item) => {
                        const key = c.slug + "/" + item.slug;
                        return (
                          <label className="form-check" key={key}>
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={subs.includes(key)}
                              onChange={() => {
                                setSubs((list) => (list.includes(key) ? list.filter((x) => x !== key) : [...list, key]));
                                setErrors((v) => ({ ...v, ["sub-" + c.slug]: "" }));
                              }}
                            />
                            {item.name}
                          </label>
                        );
                      })}
                      {newSubs.filter((x) => x.category === c.slug).map((x) => (
                        <button type="button" className="btn btn-sm btn-primary" key={x.name} aria-label={"Remove " + x.name}
                          onClick={() => setNewSubs((list) => list.filter((y) => y !== x))}>
                          {x.name} ×
                        </button>
                      ))}
                    </div>
                    <AddRow
                      placeholder={"Add a new subcategory in " + c.name}
                      onAdd={(name) => {
                        const existing = c.subcategories.find((item) => same(item.name, name));
                        if (existing) setSubs((list) => [...new Set([...list, c.slug + "/" + existing.slug])]);
                        else setNewSubs((list) => (list.some((x) => x.category === c.slug && same(x.name, name)) ? list : [...list, { category: c.slug, name }]));
                        setErrors((v) => ({ ...v, ["sub-" + c.slug]: "" }));
                      }}
                    />
                    {errors["sub-" + c.slug] && <div className="text-danger small" role="alert">{errors["sub-" + c.slug]}</div>}
                  </fieldset>
                ))}

                <div className="mb-3">
                  <span className="form-label d-block">Category not in the list?</span>
                  {newCats.map((c) => (
                    <div className="border rounded p-2 mb-2" key={c.name}>
                      <div className="d-flex justify-content-between">
                        <strong>{c.name}</strong>
                        <button type="button" className="btn btn-sm btn-link text-danger p-0" onClick={() => setNewCats((list) => list.filter((x) => x.name !== c.name))}>
                          Remove
                        </button>
                      </div>
                      <div className="d-flex flex-wrap gap-2">
                        {c.subcategories.map((sub) => (
                          <button type="button" className="btn btn-sm btn-primary" key={sub} aria-label={"Remove " + sub}
                            onClick={() => setNewCats((list) => list.map((x) => (x.name === c.name ? { ...x, subcategories: x.subcategories.filter((y) => y !== sub) } : x)))}>
                            {sub} ×
                          </button>
                        ))}
                      </div>
                      <AddRow
                        placeholder={"Add a subcategory in " + c.name}
                        onAdd={(sub) => {
                          setNewCats((list) => list.map((x) => (x.name === c.name && !x.subcategories.some((y) => same(y, sub)) ? { ...x, subcategories: [...x.subcategories, sub] } : x)));
                          setErrors((v) => ({ ...v, ["new-" + c.name]: "" }));
                        }}
                      />
                      {errors["new-" + c.name] && <div className="text-danger small" role="alert">{errors["new-" + c.name]}</div>}
                    </div>
                  ))}
                  <AddRow
                    placeholder="Add a new category"
                    onAdd={(name) => {
                      const existing = categories.find((c) => same(c.name, name));
                      if (existing) setPicked((list) => [...new Set([...list, existing.slug])]);
                      else setNewCats((list) => (list.some((x) => same(x.name, name)) ? list : [...list, { name, subcategories: [] }]));
                      setErrors((v) => ({ ...v, categories: "" }));
                    }}
                  />
                  {errors.categories && <div className="text-danger small" role="alert">{errors.categories}</div>}
                </div>

                <label className="form-label" htmlFor="seller-count">How many products will you list?</label>
                <select
                  id="seller-count"
                  className={"form-select" + (errors.count ? " is-invalid" : "")}
                  value={count}
                  onChange={(e) => {
                    setCount(e.target.value);
                    setErrors((v) => ({ ...v, count: "" }));
                  }}
                >
                  <option value="">Select</option>
                  {COUNTS.map((c) => <option key={c}>{c}</option>)}
                </select>
                {errors.count && <div className="invalid-feedback d-block">{errors.count}</div>}
                {plan === "Starter" && count && count !== COUNTS[0] && (
                  <div className="form-text">Starter allows up to 50 products. Choose Growth to list more.</div>
                )}

                <label className="form-label mt-3" htmlFor="seller-brand">Brand name (optional)</label>
                <input id="seller-brand" className="form-control mb-3" maxLength={60} value={brand} onChange={(e) => setBrand(e.target.value)} />
              </>
            )}

            {FIELDS[step].map((f) => (
              <div className="mb-3" key={f.name}>
                <label className="form-label" htmlFor={"seller-" + f.name}>{f.label}</label>
                <input
                  id={"seller-" + f.name}
                  className={"form-control" + (errors[f.name] ? " is-invalid" : "")}
                  type={f.type ?? "text"}
                  maxLength={f.max}
                  value={values[f.name] ?? ""}
                  onChange={change(f)}
                />
                {errors[f.name] && <div className="invalid-feedback">{errors[f.name]}</div>}
              </div>
            ))}

            {status && <div className="alert alert-danger" role="alert">{status}</div>}

            <div className="d-flex justify-content-between">
              <button type="button" className="btn btn-outline-secondary" disabled={!step || busy} onClick={() => { setStep(step - 1); setErrors({}); setStatus(""); }}>
                Back
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {step < STEPS.length - 1 ? "Next" : busy ? "Sending…" : "Submit request"}
              </button>
            </div>
          </form>
        )}
      </Modal.Body>
    </Modal>
  );
}
