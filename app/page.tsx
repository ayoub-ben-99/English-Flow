import { ArrowDown, BookOpen, Check, ChevronLeft, Headphones, Mic, PenLine, Users, Wrench, X } from "lucide-react";
import Link from "next/link";
import { HeroIntro } from "@/components/english/motion/HeroIntro";
import { OwlHero } from "@/components/english/motion/OwlHero";
import { PopIn } from "@/components/english/motion/PopIn";
import { ScrollProgress } from "@/components/english/motion/ScrollProgress";
import { SectionHead } from "@/components/english/ui/SectionHead";
import { SiteLogo } from "@/components/english/layout/SiteLogo";
import { StatsStrip } from "@/components/english/progress/StatsStrip";
import { ThemeToggle } from "@/components/english/ui/ThemeToggle";

const HERO_TITLE_WORDS = ["تعلّم", "الإنجليزية", "بنفسك"];

const phases = [
  {
    tint: "tint-mint",
    tag: "tag-green",
    time: "الأسابيع 1 – 3",
    title: "الأساس",
    description: "بناء بنك سمعي ومفردات عالية التكرار، قبل أي محاولة إنتاج.",
    points: "300–500 كلمة (Oxford 3000) عبر Anki · استماع مبسط يومي · جمل كاملة لا كلمات معزولة",
  },
  {
    tint: "tint-sky",
    tag: "tag-purple",
    time: "الأسابيع 4 – 8",
    title: "الانغماس الموجّه",
    description: "محتوى أعلى من مستواك بقليل، بلا ترجمة ذهنية.",
    points: "React docs بالإنجليزية · فيديوهات مبسطة · الفهم المباشر لا كلمة بكلمة",
  },
  {
    tint: "tint-yellow-bold",
    tag: "tag-orange",
    time: "من الأسبوع 6 وما بعده",
    title: "الإنتاج",
    description: "الكلام والكتابة يبدآن مبكراً، حتى بمستوى ضعيف.",
    points: "Shadowing عشر دقائق يومياً · محادثة italki أسبوعية · تصحيح Grammarly",
  },
  {
    tint: "tint-lavender",
    tag: "tag-purple",
    time: "بعد شهرين تقريباً",
    title: "الصقل",
    description: "القواعد لتفسير أخطاء لاحظتها فعلاً في كلامك.",
    points: "English Grammar in Use · أخطاؤك المتكررة فقط · مراجعة دورية",
  },
];

const tips = [
  {
    Icon: Headphones,
    tint: "tint-mint",
    title: "استمع يومياً",
    text: "20–30 دقيقة من محتوى مبسط قريب من مستواك — الأذن تتعلم قبل اللسان.",
  },
  {
    Icon: BookOpen,
    tint: "tint-sky",
    title: "احفظ جملاً لا كلمات",
    text: "استخدم التكرار المتباعد (Anki) بجمل كاملة، فالكلمة وحدها سريعة النسيان.",
  },
  {
    Icon: Mic,
    tint: "tint-yellow-bold",
    title: "قلّد بصوت عالٍ",
    text: "تقنية Shadowing: كرر ما تسمعه بنفس النبرة 10 دقائق يومياً لتحسين النطق.",
  },
  {
    Icon: PenLine,
    tint: "tint-lavender",
    title: "اكتب كل يوم",
    text: "بضع جمل بسيطة يومياً تثبّت المفردات والقواعد أكثر من القراءة وحدها.",
  },
  {
    Icon: Users,
    tint: "tint-rose",
    title: "تحدث أسبوعياً",
    text: "محادثة حقيقية واحدة أسبوعياً — ابدأ بمستواك الحالي ولا تنتظر الكمال.",
  },
  {
    Icon: Wrench,
    tint: "tint-cream",
    title: "صحح من أخطائك",
    text: "ادرس القاعدة فقط عندما تفسر خطأ ارتكبته فعلاً — هكذا تلتصق بذهنك.",
  },
];

const startSteps = [
  { when: "اليوم", what: "نزّل Anki + مجموعة Oxford 3000" },
  { when: "هذا الأسبوع", what: "20–30 دقيقة يومياً استماع لمحتوى مبسط" },
  { when: "عادة يومية", what: "Shadowing عشر دقائق من فيديو قصير" },
  { when: "بعد 4–6 أسابيع", what: "أول محادثة على italki" },
];

const oldWay = [
  "قواعد مجردة قبل أي تعرض فعلي للغة",
  "حفظ كلمات معزولة بلا سياق أو جملة",
  "الأولوية للصحة النحوية قبل الفهم",
  "لا استخدام فعلي، فتبقى معرفة خاملة",
];

const newWay = [
  "تعرّض مفهوم أولاً: سمع وقراءة قريبة من مستواك",
  "مفردات ضمن جمل كاملة، بتكرار متباعد",
  "إنتاج مبكر للكلام، حتى بمستوى ضعيف",
  "القواعد تفسّر أخطاء حقيقية، لا نقطة بداية",
];

export default function HomePage() {
  return (
    <div>
      <ScrollProgress />
      <header
        className="sticky top-0 z-40"
        style={{
          background: "var(--md-sys-color-surface)",
          borderBottom: "1px solid var(--md-sys-color-outline-variant)",
        }}
      >
        <div
          className="mx-auto flex h-16 items-center justify-between px-4 sm:px-6"
          style={{ maxWidth: 960 }}
        >
          <span className="flex min-w-0 items-center gap-2 text-lg font-semibold">
            <span className="shrink-0" style={{ color: "var(--md-sys-color-primary)" }}>
              <SiteLogo className="h-8 w-8" />
            </span>
            <span className="truncate">تعلم الإنجليزية</span>
          </span>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/english"
              className="press inline-flex min-h-11 items-center rounded-lg px-5 text-sm font-medium"
              style={{
                background: "var(--md-sys-color-primary)",
                color: "var(--md-sys-color-on-primary)",
              }}
            >
              ابدأ التعلم
            </Link>
          </div>
        </div>
      </header>

      <HeroIntro>
        <div
          className="mx-auto grid items-center gap-10 px-4 sm:px-6 md:grid-cols-[1.15fr_0.85fr]"
          style={{ maxWidth: 960, paddingTop: 64, paddingBottom: 56 }}
        >
          <div className="min-w-0">
            <p data-hero className="tag tag-green inline-block">
              مسار شخصي، لا منهج عام
            </p>
            <h1
              className="mt-4 font-semibold tracking-tight"
              style={{ fontSize: "clamp(36px, 6vw, 60px)", lineHeight: 1.08 }}
            >
              {HERO_TITLE_WORDS.map((w, i) => (
                <span key={i} data-bounce className="inline-block">
                  {w}
                  {i < HERO_TITLE_WORDS.length - 1 ? "\u00A0" : ""}
                </span>
              ))}
            </h1>
            <p data-hero className="muted mt-5 max-w-xl text-lg">
              اللغة تُكتسب بالتعرّض المفهوم والاستخدام الفعلي، لا بحفظ القواعد
              نظرياً.
            </p>
            <div data-hero className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/english"
                data-cta
                className="press group inline-flex min-h-12 items-center gap-2 rounded-lg px-7 text-base font-semibold"
                style={{
                  background: "var(--md-sys-color-primary)",
                  color: "var(--md-sys-color-on-primary)",
                }}
              >
                ابدأ الآن
                <span data-cta-icon className="inline-flex">
                  <ArrowDown className="h-5 w-5" aria-hidden="true" />
                </span>
              </Link>
              <a
                href="#path"
                className="press inline-flex min-h-12 items-center gap-1.5 rounded-lg px-5 text-sm font-medium underline-offset-4 hover:underline"
                style={{ color: "var(--md-sys-color-primary)" }}
              >
                شاهد المراحل
              </a>
            </div>
          </div>
          <div data-hero className="w-full">
            <OwlHero />
          </div>
        </div>
      </HeroIntro>

      <StatsStrip />

      <main>
        <div className="mx-auto px-4 sm:px-6" style={{ maxWidth: 960 }}>
          <section id="diagnosis" className="py-16" aria-labelledby="diagnosis-title">
            <SectionHead id="diagnosis-title">لماذا فشلت الطريقة التقليدية</SectionHead>
            <div className="grid gap-4 md:grid-cols-2">
              <PopIn>
                <div className="card hover-lift h-full p-8">
                  <h3 className="mb-4 text-xl font-semibold">الطريقة التي فشلت</h3>
                  <ul className="card-ink space-y-3">
                    {oldWay.map((t) => (
                      <li key={t} className="flex items-start gap-3">
                        <X
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: "var(--muted)" }}
                          aria-hidden="true"
                        />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </PopIn>
              <PopIn delay={0.08}>
                <div className="card hover-lift tint-mint h-full p-8">
                  <h3 className="mb-4 text-xl font-semibold">الطريقة التي تعمل</h3>
                  <ul className="card-ink space-y-3">
                    {newWay.map((t) => (
                      <li key={t} className="flex items-start gap-3">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: "var(--tag-green-ink)" }}
                          strokeWidth={3}
                          aria-hidden="true"
                        />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </PopIn>
            </div>
          </section>
        </div>

        <section id="path" className="pb-16" aria-labelledby="path-title">
          <div className="mx-auto px-4 sm:px-6" style={{ maxWidth: 960 }}>
            <SectionHead id="path-title">المسار: أربع مراحل</SectionHead>
            <ol className="space-y-4">
              {phases.map((p, i) => (
                <li key={p.title}>
                  <PopIn delay={(i % 2) * 0.04}>
                    <div className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                          style={{
                            background: "var(--md-sys-color-primary)",
                            color: "var(--md-sys-color-on-primary)",
                          }}
                          aria-hidden="true"
                        >
                          {i + 1}
                        </span>
                        {i < phases.length - 1 ? (
                          <span
                            className="mt-2 w-px flex-1"
                            style={{ background: "var(--md-sys-color-outline-variant)" }}
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <article className={`card hover-lift group min-w-0 flex-1 p-6 ${p.tint}`}>
                        <span className={`tag ${p.tag}`}>{p.time}</span>
                        <h3 className="mb-2 mt-3 text-xl font-semibold">{p.title}</h3>
                        <p className="card-ink mb-4">{p.description}</p>
                        <ul className="flex flex-wrap gap-2">
                          {p.points.split(" · ").map((pt) => (
                            <li
                              key={pt}
                              className="rounded-full px-3 py-1 text-xs font-medium"
                              style={{
                                background: "var(--md-sys-color-surface)",
                                color: "var(--md-sys-color-on-surface)",
                              }}
                            >
                              {pt}
                            </li>
                          ))}
                        </ul>
                      </article>
                    </div>
                  </PopIn>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="mx-auto px-4 sm:px-6" style={{ maxWidth: 960 }}>
          <section className="pb-16" aria-labelledby="qa-title">
            <SectionHead id="qa-title">قواعد أم مفردات؟ حفظ أم لا؟</SectionHead>
            <div className="grid gap-4 md:grid-cols-2">
              <PopIn>
                <div className="card hover-lift tint-cream h-full p-8" style={{ borderColor: "transparent" }}>
                  <h3 className="mb-2 text-xl font-semibold">المفردات أولاً</h3>
                  <p className="card-ink text-sm">
                    بدون كلمات لا معنى للقواعد. التكرار المتباعد ضمن جملة كاملة
                    — الفرق عن تجربة الفرنسية.
                  </p>
                </div>
              </PopIn>
              <PopIn delay={0.08}>
                <div className="card hover-lift h-full p-8">
                  <h3 className="mb-2 text-xl font-semibold">القواعد لاحقاً، وظيفياً</h3>
                  <p className="card-ink text-sm">
                    تُدرَس عند الحاجة لتفسير خطأ ارتكبته، لا كمنهج مستقل من اليوم
                    الأول.
                  </p>
                </div>
              </PopIn>
            </div>
          </section>

          <section className="pb-16" aria-labelledby="start-title">
            <SectionHead id="start-title">ابدأ اليوم: أربع خطوات</SectionHead>
            <ol className="grid gap-4 sm:grid-cols-2">
              {startSteps.map((s, i) => (
                <li key={s.when}>
                  <PopIn delay={(i % 2) * 0.06}>
                    <div className="card hover-lift group flex h-full items-start gap-4 p-5">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                        style={{
                          background: "var(--md-sys-color-primary-container)",
                          color: "var(--md-sys-color-on-primary-container)",
                        }}
                        aria-hidden="true"
                      >
                        {i + 1}
                      </span>
                      <div>
                        <p className="muted text-xs font-medium">{s.when}</p>
                        <p className="mt-1 font-medium">{s.what}</p>
                      </div>
                    </div>
                  </PopIn>
                </li>
              ))}
            </ol>
          </section>

          <section className="pb-16" aria-labelledby="tips-title">
            <SectionHead id="tips-title">نصائح وتقنيات للتعلم الذاتي</SectionHead>
            <div className="grid gap-4 sm:grid-cols-2">
              {tips.map((t, i) => (
                <PopIn key={t.title} delay={(i % 2) * 0.06}>
                  <article className={`card hover-lift group h-full p-6 ${t.tint}`}>
                    <span
                      className="icon-wiggle inline-flex h-11 w-11 items-center justify-center rounded-xl"
                      style={{ background: "var(--md-sys-color-surface)" }}
                    >
                      <t.Icon
                        className="h-5 w-5"
                        style={{ color: "var(--md-sys-color-primary)" }}
                        aria-hidden="true"
                      />
                    </span>
                    <h3 className="mb-1 mt-4 text-lg font-semibold">{t.title}</h3>
                    <p className="card-ink text-sm">{t.text}</p>
                  </article>
                </PopIn>
              ))}
            </div>
          </section>

          <PopIn>
            <section
              className="mb-16 rounded-2xl p-8 text-center md:p-12"
              style={{
                background: "var(--md-sys-color-primary)",
                color: "var(--md-sys-color-on-primary)",
              }}
              aria-labelledby="cta-title"
            >
              <h2 id="cta-title" className="text-2xl font-semibold md:text-3xl">
                جاهز لأول جلسة؟
              </h2>
              <p className="mx-auto mt-2 max-w-md opacity-80">
                ابدأ بكلمات قليلة اليوم، والباقي يأتي بالتكرار.
              </p>
              <Link
                href="/english"
                className="press group hover-lift mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg px-7 font-semibold"
                style={{
                  background: "var(--md-sys-color-on-primary)",
                  color: "var(--md-sys-color-primary)",
                }}
              >
                ابدأ التعلم
                <ChevronLeft
                  className="h-5 w-5 transition-transform motion-safe:group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </section>
          </PopIn>
        </div>
      </main>
    </div>
  );
}
