import Link from "next/link";
import { GraduationCap, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Skill<span className="text-blue-600">Sphere</span>
                </span>
                <p className="text-[11px] font-semibold text-violet-600 dark:text-violet-400">
                  Learn Today. Build Tomorrow.
                </p>
              </div>
            </Link>
            <p className="mt-4 text-sm leading-relaxed">
              A 100% free online learning platform combining structured curricula, interactive PDF
              study guides, module quizzes, and verified certificates for every learner.
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Always 100% Free • Zero Paywalls</span>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/courses" className="hover:text-blue-600 dark:hover:text-blue-400">
                  Explore Free Courses
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-blue-600 dark:hover:text-blue-400">
                  All 20 Categories
                </Link>
              </li>
              <li>
                <Link href="/verify" className="hover:text-blue-600 dark:hover:text-blue-400">
                  Certificate Verification
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-blue-600 dark:hover:text-blue-400">
                  About SkillSphere
                </Link>
              </li>
              <li>
                <Link href="/help" className="hover:text-blue-600 dark:hover:text-blue-400">
                  Help & Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Tracks */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Popular Tracks
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/courses/full-stack-web-development"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Full Stack Web Development
                </Link>
              </li>
              <li>
                <Link
                  href="/courses?category=artificial-intelligence-and-machine-learning"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  AI & Machine Learning
                </Link>
              </li>
              <li>
                <Link
                  href="/courses?category=cybersecurity"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Cybersecurity Defense
                </Link>
              </li>
              <li>
                <Link
                  href="/courses?category=civil-services-upsc-ias-ssc-banking"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Civil Services (UPSC / SSC)
                </Link>
              </li>
              <li>
                <Link
                  href="/courses?category=graphic-design-and-ui-ux"
                  className="hover:text-blue-600 dark:hover:text-blue-400"
                >
                  Graphic Design & UI/UX
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & Social */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Contact Us
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-600" />
                <span>support@skillsphere.org</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-600" />
                <span>+1 (800) 555-0199</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span>Global Open EdTech Campus</span>
              </li>
            </ul>
            <div className="mt-5 flex items-center gap-2">
              {["GitHub", "LinkedIn", "YouTube", "X"].map((social) => (
                <a
                  key={social}
                  href={`#${social.toLowerCase()}`}
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-800 dark:hover:border-blue-400"
                >
                  {social}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs sm:flex-row dark:border-slate-800">
          <p>© {new Date().getFullYear()} SkillSphere Open Learning Initiative. All rights reserved.</p>
          <p>Built for learners worldwide — Free courses, PDF study guides & verified certificates.</p>
        </div>
      </div>
    </footer>
  );
}
