"use client";

import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  ArrowUpRight,
  Award,
  BriefcaseBusiness,
  Check,
  Eye,
  EyeOff,
  FileText,
  ImagePlus,
  LogOut,
  Mail,
  Menu,
  MonitorPlay,
  FolderGit2,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { Certificate, Experience, PortfolioProject, PortfolioSettings, SiteContent } from "@/lib/content";

type AdminMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
};

type AdminTab = "tv" | "experience" | "certificates" | "projects" | "messages" | "about";
type Notice = { kind: "success" | "error" | "info"; text: string } | null;

const emptyContent: SiteContent = {
  about: { eyebrow: "About me", title: "", body: "" },
  experience: [],
  certificates: [],
  projects: [],
  portfolio: { heroImageUrl: "/assets/profile/1796051830594-1000106376.jpg", cvUrl: "/assets/certificates/cv.pdf", skills: [] },
};

const tabs: { id: AdminTab; label: string; icon: typeof BriefcaseBusiness }[] = [
  { id: "tv", label: "TV Setup", icon: MonitorPlay },
  { id: "experience", label: "Experience", icon: BriefcaseBusiness },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "messages", label: "Messages", icon: Mail },
  { id: "about", label: "About", icon: FileText },
];

const skillSuggestions = [
  "AWS", "Azure", "C", "C#", "C++", "CSS", "Django", "Docker", "Express", "FastAPI", "Figma", "Firebase", "Flask", "Git", "GitHub", "Go", "HTML", "Java", "JavaScript", "Laravel", "Linux", "MongoDB", "MySQL", "NestJS", "Next.js", "Node.js", "PHP", "PostgreSQL", "Python", "PyTorch", "React", "Rust", "Supabase", "Tailwind CSS", "TensorFlow", "Three.js", "TypeScript", "Vue.js",
];

function normalizeContent(value: Partial<SiteContent>): SiteContent {
  return {
    ...emptyContent,
    ...value,
    about: { ...emptyContent.about, ...value.about },
    portfolio: { ...emptyContent.portfolio, ...value.portfolio, skills: value.portfolio?.skills ?? [] },
    experience: value.experience ?? [],
    certificates: value.certificates ?? [],
    projects: value.projects ?? [],
  };
}

export default function AdminDashboard() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [content, setContent] = useState<SiteContent>(emptyContent);
  const [messages, setMessages] = useState<AdminMessage[]>([]);
  const [tab, setTab] = useState<AdminTab>("experience");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editingExperienceId, setEditingExperienceId] = useState<string | null>(null);
  const [editingCertificateId, setEditingCertificateId] = useState<string | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<"login" | "save" | "logout" | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      try {
        const sessionResponse = await fetch("/api/admin/session", { cache: "no-store" });
        if (!active) return;
        if (!sessionResponse.ok) {
          setLoggedIn(false);
          return;
        }
        const session = await sessionResponse.json() as { authenticated?: boolean };
        if (session.authenticated) {
          const contentResponse = await fetch("/api/admin/content", { cache: "no-store" });
          if (!contentResponse.ok) throw new Error("Your session is active, but portfolio content could not be loaded.");
          setContent(normalizeContent(await contentResponse.json() as Partial<SiteContent>));
          setLoggedIn(true);
          await loadMessages(active);
        } else {
          setLoggedIn(false);
        }
      } catch {
        if (active) {
          setLoggedIn(false);
          setNotice({ kind: "error", text: "Admin service is unavailable. Try again in a moment." });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void checkSession();
    return () => { active = false; };
  }, []);

  async function loadMessages(isActive = true) {
    try {
      const response = await fetch("/api/admin/messages");
      if (response.ok && isActive) setMessages(await response.json() as AdminMessage[]);
    } catch {
      if (isActive) setNotice({ kind: "error", text: "Messages could not be loaded." });
    }
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("login");
    setNotice({ kind: "info", text: "Checking your credentials..." });
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { message?: string };
        setNotice({ kind: "error", text: result.message ?? "Those credentials did not match." });
        return;
      }
      const contentResponse = await fetch("/api/admin/content");
      if (!contentResponse.ok) throw new Error("Signed in, but portfolio content could not be loaded.");
      setContent(normalizeContent(await contentResponse.json() as Partial<SiteContent>));
      setLoggedIn(true);
      setPassword("");
      setNotice({ kind: "success", text: "You are signed in." });
      await loadMessages();
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Sign in failed." });
    } finally {
      setBusy(null);
    }
  }

  async function saveContent(): Promise<boolean> {
    setBusy("save");
    setNotice({ kind: "info", text: "Publishing portfolio content..." });
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(content),
      });
      const result = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Changes could not be published.");
      setNotice({ kind: "success", text: "Changes published. The public portfolio will update shortly." });
      return true;
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Save failed." });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function uploadCertificate(file: File, id: string) {
    setUploadingId(id);
    setNotice({ kind: "info", text: "Uploading certificate image..." });
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "certificate");
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const result = await response.json().catch(() => ({})) as { url?: string; message?: string };
      if (!response.ok || !result.url) throw new Error(result.message ?? "Image upload failed.");
      setContent((current) => ({
        ...current,
        certificates: current.certificates.map((item) => item.id === id ? { ...item, imageUrl: result.url } : item),
      }));
      setNotice({ kind: "success", text: "Image uploaded. Publish changes to update the portfolio." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Image upload failed." });
    } finally {
      setUploadingId(null);
    }
  }

  async function uploadPortfolioAsset(file: File, kind: "hero" | "resume") {
    setUploadingId(kind);
    setNotice({ kind: "info", text: kind === "hero" ? "Uploading TV wallpaper..." : "Uploading CV..." });
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const result = await response.json().catch(() => ({})) as { url?: string; message?: string };
      if (!response.ok || !result.url) throw new Error(result.message ?? "Upload failed.");
      setContent((current) => ({
        ...current,
        portfolio: {
          heroImageUrl: current.portfolio?.heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg",
          cvUrl: current.portfolio?.cvUrl || "",
          skills: current.portfolio?.skills || [],
          [kind === "hero" ? "heroImageUrl" : "cvUrl"]: result.url,
        },
      }));
      setNotice({ kind: "success", text: `${kind === "hero" ? "TV wallpaper" : "CV"} uploaded and published. The live portfolio will use the newest file.` });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      setUploadingId(null);
    }
  }

  function addExperience() {
    const item: Experience = {
      id: crypto.randomUUID(), role: "", company: "", period: "", description: "",
      location: "", technologies: [], visible: true, order: content.experience.length + 1,
    };
    setContent((current) => ({ ...current, experience: [...current.experience, item] }));
    setEditingExperienceId(item.id);
  }

  function addCertificate() {
    const item: Certificate = {
      id: crypto.randomUUID(), title: "", issuer: "", description: "", date: "",
      credentialId: "", credentialUrl: "", imageUrl: "", visible: true,
      order: content.certificates.length + 1,
    };
    setContent((current) => ({ ...current, certificates: [...current.certificates, item] }));
    setEditingCertificateId(item.id);
  }

  function updateExperience(id: string, patch: Partial<Experience>) {
    setContent((current) => ({ ...current, experience: current.experience.map((item) => item.id === id ? { ...item, ...patch } : item) }));
  }

  function addProject() {
    const item: PortfolioProject = {
      id: crypto.randomUUID(), name: "", description: "", htmlUrl: "", productionUrl: "", screenshotUrl: "", language: "", topics: [], visible: true, order: (content.projects?.length ?? 0) + 1,
    };
    setContent((current) => ({ ...current, projects: [...(current.projects ?? []), item] }));
    setEditingProjectId(item.id);
  }

  function updateProject(id: string, patch: Partial<PortfolioProject>) {
    setContent((current) => ({ ...current, projects: (current.projects ?? []).map((item) => item.id === id ? { ...item, ...patch } : item) }));
  }

  function updateCertificate(id: string, patch: Partial<Certificate>) {
    setContent((current) => ({ ...current, certificates: current.certificates.map((item) => item.id === id ? { ...item, ...patch } : item) }));
  }

  function updatePortfolio(patch: Partial<PortfolioSettings>) {
    setContent((current) => ({
      ...current,
      portfolio: {
        heroImageUrl: current.portfolio?.heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg",
        cvUrl: current.portfolio?.cvUrl || "",
        skills: current.portfolio?.skills || [],
        ...patch,
      },
    }));
  }

  async function deleteMessage(message: AdminMessage) {
    if (!window.confirm(`Delete the message from ${message.name}?`)) return;
    try {
      const response = await fetch("/api/admin/messages", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: message.id }),
      });
      if (!response.ok) throw new Error("Message could not be deleted.");
      setMessages((current) => current.filter((item) => item.id !== message.id));
      setNotice({ kind: "success", text: "Message deleted." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Delete failed." });
    }
  }

  async function logout() {
    setBusy("logout");
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      window.location.assign("/admin");
    }
  }

  if (loading) {
    return <main className="admin-shell admin-loading-screen"><span className="admin-orb" /><p>Opening your workspace...</p></main>;
  }

  if (!loggedIn) {
    return (
      <main className="admin-shell admin-login-shell">
        <section className="admin-login-layout" aria-labelledby="admin-login-title">
          <div className="admin-login-brand">
            <a href="/" className="admin-brand-link"><span className="admin-logo"><ShieldCheck size={21} /></span><span>Dagim Desalegn<small>Portfolio studio</small></span></a>
            <div className="admin-login-message">
              <p className="admin-kicker">Private workspace</p>
              <h1>Keep the story<br />up to date.</h1>
              <p>Edit experience, certificates, and the words that introduce your work.</p>
            </div>
            <span className="admin-login-edition">CONTENT CONTROL / 01</span>
          </div>
          <form onSubmit={login} className="admin-login-form">
            <a href="/" className="admin-back-link">← Back to portfolio</a>
            <p className="admin-kicker">Administrator access</p>
            <h2 id="admin-login-title">Welcome back</h2>
            <p className="admin-login-hint">Sign in to manage your public portfolio.</p>
            <label className="admin-field">
              <span>Username</span>
              <input autoComplete="username" autoCapitalize="none" required value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Your username" className="admin-input" />
            </label>
            <label className="admin-field">
              <span>Password</span>
              <input autoComplete="current-password" required type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" className="admin-input" />
            </label>
            {notice && <NoticeView notice={notice} />}
            <button type="submit" disabled={busy === "login"} className="admin-primary admin-login-submit">
              {busy === "login" ? "Signing in..." : "Sign in securely"}<ArrowUpRight size={16} />
            </button>
            <p className="admin-secure-note"><ShieldCheck size={14} /> Private content management</p>
          </form>
        </section>
      </main>
    );
  }

  const currentTab = tabs.find((item) => item.id === tab) ?? tabs[0];
  const TabIcon = currentTab.icon;

  return (
    <main className="admin-shell admin-dashboard-shell">
      <div className="admin-dashboard-layout">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-head">
            <a href="/" className="admin-brand-link"><span className="admin-logo"><ShieldCheck size={21} /></span><span>Dagim Desalegn<small>Portfolio studio</small></span></a>
            <button type="button" className="admin-mobile-toggle" aria-label={mobileNavOpen ? "Close admin navigation" : "Open admin navigation"} aria-expanded={mobileNavOpen} aria-controls="admin-section-nav" onClick={() => setMobileNavOpen((open) => !open)}>
              {mobileNavOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
          <p className="admin-nav-label">Workspace</p>
          <nav id="admin-section-nav" className={`admin-nav ${mobileNavOpen ? "admin-nav-open" : ""}`} aria-label="Admin sections">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button key={id} type="button" onClick={() => { setTab(id); setMobileNavOpen(false); }} className={`admin-nav-item ${tab === id ? "admin-nav-item-active" : ""}`} aria-current={tab === id ? "page" : undefined}>
                <Icon size={17} /><span>{label}</span>{id === "messages" && messages.length > 0 && <b>{messages.length}</b>}
              </button>
            ))}
          </nav>
          <div className="admin-sidebar-foot"><span className="admin-online-dot" /> Content sync ready</div>
        </aside>

        <div className="admin-main-column">
          <header className="admin-topbar">
            <div><p className="admin-kicker">Portfolio control</p><p className="admin-breadcrumb">Workspace <span>/</span> {currentTab.label}</p></div>
            <div className="admin-top-actions">
              <a href="/" target="_blank" rel="noreferrer" className="admin-secondary">View portfolio <ArrowUpRight size={14} /></a>
              <button type="button" onClick={logout} disabled={busy === "logout"} className="admin-logout"><LogOut size={15} /><span>{busy === "logout" ? "Signing out" : "Sign out"}</span></button>
            </div>
          </header>

          <section className="admin-workspace" aria-labelledby="admin-section-title">
            <div className="admin-page-heading">
              <span className="admin-heading-icon"><TabIcon size={19} /></span>
              <div><h1 id="admin-section-title">{currentTab.label}</h1><p>{tabDescription(tab)}</p></div>
            </div>

            <div className="admin-stat-strip" aria-label="Portfolio content totals">
              <div><span>Experience</span><strong>{content.experience.length}</strong></div>
              <div><span>Certificates</span><strong>{content.certificates.length}</strong></div>
              <div><span>Projects</span><strong>{content.projects?.length ?? 0}</strong></div>
              <div><span>Inbox</span><strong>{messages.length}</strong></div>
              <p>Changes publish to the live portfolio after saving.</p>
            </div>

            {tab === "tv" && <section className="admin-content-card admin-tv-setup" aria-label="Customize TV home screen">
              <div className="admin-tv-setup-intro"><span className="admin-heading-icon"><MonitorPlay size={18} /></span><div><h2>TV home screen</h2><p>Choose the photo shown when the TV turns on, set your CV destination, and edit skills displayed on channel 02.</p></div></div>
              <div className="admin-tv-settings-grid">
                <div className="admin-tv-photo-preview"><img src={content.portfolio?.heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg"} alt="Current TV home wallpaper preview" /><span>ON-SCREEN WALLPAPER</span></div>
                <div className="admin-tv-form-fields">
                  <Field label="Hero image URL" value={content.portfolio?.heroImageUrl || ""} onChange={(value) => updatePortfolio({ heroImageUrl: value })} placeholder="/assets/profile/image.jpg or image URL" />
                  <label className="admin-upload-field"><span><ImagePlus size={17} /> Replace TV wallpaper</span><small>{uploadingId === "hero" ? "Uploading..." : "JPG, PNG or WebP, up to 5 MB"}</small><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingId === "hero"} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadPortfolioAsset(file, "hero"); event.currentTarget.value = ""; }} /></label>
                  <Field label="CV URL" value={content.portfolio?.cvUrl || ""} onChange={(value) => updatePortfolio({ cvUrl: value })} placeholder="/assets/resume/your-cv.pdf" />
                  <label className="admin-upload-field"><span><FileText size={17} /> Upload CV PDF</span><small>{uploadingId === "resume" ? "Uploading..." : "PDF, up to 10 MB"}</small><input type="file" accept="application/pdf,.pdf" disabled={uploadingId === "resume"} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadPortfolioAsset(file, "resume"); event.currentTarget.value = ""; }} /></label>
                  <SkillsPicker skills={content.portfolio?.skills ?? []} onChange={(skills) => updatePortfolio({ skills })} />
                  <div className="admin-tv-preview-skills"><span>ON-SCREEN SKILLS</span><div>{(content.portfolio?.skills || []).filter(Boolean).map((skill) => <b key={skill}>{skill}</b>)}</div></div>
                </div>
              </div>
            </section>}

            {tab === "experience" && <section className="admin-panel" aria-label="Manage experience">
              {content.experience.length === 0 && <EmptyState icon={<BriefcaseBusiness size={19} />} title="No experience added" detail="Add a role to begin building your work history." />}
              {content.experience.map((item, index) => <article key={item.id} className="admin-content-card admin-record-card">
                <div className="admin-record-head">
                  <span className="admin-record-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-record-title"><h2>{item.role || "New experience"}</h2><p>{item.company || "Add an organization"}</p></div>
                  <div className="admin-record-actions">
                    {editingExperienceId === item.id ? (
                      <button type="button" className="admin-record-update" onClick={async () => { if (await saveContent()) setEditingExperienceId(null); }} disabled={busy === "save"} aria-label={`Update ${item.role || "experience"}`}><Check size={15} /><span>Update</span></button>
                    ) : (
                      <button type="button" className="admin-record-edit" onClick={() => setEditingExperienceId(item.id)} aria-label={`Edit ${item.role || "experience"}`}><Pencil size={15} /><span>Edit</span></button>
                    )}
                    <button type="button" className="admin-square" onClick={() => updateExperience(item.id, { visible: item.visible === false })} aria-label={item.visible === false ? "Show experience" : "Hide experience"} title={item.visible === false ? "Show on portfolio" : "Hide from portfolio"}>{item.visible === false ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    <button type="button" className="admin-delete" onClick={() => setContent((current) => ({ ...current, experience: current.experience.filter((entry) => entry.id !== item.id) }))} aria-label={`Delete ${item.role || "experience"}`} title="Delete experience"><Trash2 size={16} /></button>
                  </div>
                </div>
                {item.visible === false && <p className="admin-hidden-note">Hidden from the public portfolio</p>}
                {editingExperienceId === item.id ? (
                  <div className="admin-form-grid">
                    <Field label="Role" value={item.role} onChange={(value) => updateExperience(item.id, { role: value })} placeholder="e.g. Software Engineer" />
                    <Field label="Company" value={item.company} onChange={(value) => updateExperience(item.id, { company: value })} placeholder="Organization" />
                    <Field label="Period" value={item.period} onChange={(value) => updateExperience(item.id, { period: value })} placeholder="e.g. 2024 - Present" />
                    <Field label="Location" value={item.location ?? ""} onChange={(value) => updateExperience(item.id, { location: value })} placeholder="City or remote" />
                    <TextAreaField label="Description" value={item.description} onChange={(value) => updateExperience(item.id, { description: value })} placeholder="What you worked on and the impact it had" rows={4} wide />
                    <Field label="Technologies" value={(item.technologies ?? []).join(", ")} onChange={(value) => updateExperience(item.id, { technologies: value.split(",").map((entry) => entry.trim()).filter(Boolean) })} placeholder="React, TypeScript, ..." wide />
                    <Field label="Display order" type="number" value={String(item.order ?? index + 1)} onChange={(value) => updateExperience(item.id, { order: Number(value) || 0 })} />
                  </div>
                ) : (
                  <div className="admin-record-summary">
                    {item.description && <p>{item.description}</p>}
                    <div>{item.period && <span>{item.period}</span>}{item.location && <span>{item.location}</span>}{item.technologies?.map((technology) => <span key={technology}>{technology}</span>)}</div>
                  </div>
                )}
              </article>)}
              <button type="button" className="admin-add-card" onClick={addExperience}><Plus size={16} /> Add experience</button>
            </section>}

            {tab === "certificates" && <section className="admin-panel" aria-label="Manage certificates">
              <div className="admin-panel-intro"><ImagePlus size={18} /><p>Use a credential link, upload an image, or add both. Uploaded images must be JPG, PNG, or WebP under 5 MB.</p></div>
              {content.certificates.length === 0 && <EmptyState icon={<Award size={19} />} title="No certificates added" detail="Add your first certification or achievement." />}
              {content.certificates.map((item, index) => <article key={item.id} className="admin-content-card admin-record-card">
                <div className="admin-record-head">
                  <span className="admin-record-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-record-title"><h2>{item.title || "New certificate"}</h2><p>{item.issuer || "Add an issuer"}</p></div>
                  <div className="admin-record-actions">
                    {editingCertificateId === item.id ? (
                      <button type="button" className="admin-record-update" onClick={async () => { if (await saveContent()) setEditingCertificateId(null); }} disabled={busy === "save"} aria-label={`Update ${item.title || "certificate"}`}><Check size={15} /><span>Update</span></button>
                    ) : (
                      <button type="button" className="admin-record-edit" onClick={() => setEditingCertificateId(item.id)} aria-label={`Edit ${item.title || "certificate"}`}><Pencil size={15} /><span>Edit</span></button>
                    )}
                    <button type="button" className="admin-square" onClick={() => updateCertificate(item.id, { visible: item.visible === false })} aria-label={item.visible === false ? "Show certificate" : "Hide certificate"} title={item.visible === false ? "Show on portfolio" : "Hide from portfolio"}>{item.visible === false ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    <button type="button" className="admin-delete" onClick={() => setContent((current) => ({ ...current, certificates: current.certificates.filter((entry) => entry.id !== item.id) }))} aria-label={`Delete ${item.title || "certificate"}`} title="Delete certificate"><Trash2 size={16} /></button>
                  </div>
                </div>
                {item.visible === false && <p className="admin-hidden-note">Hidden from the public portfolio</p>}
                {editingCertificateId === item.id ? (
                  <div className="admin-form-grid">
                    <Field label="Certificate title" value={item.title} onChange={(value) => updateCertificate(item.id, { title: value })} placeholder="Award or course name" />
                    <Field label="Issuer" value={item.issuer} onChange={(value) => updateCertificate(item.id, { issuer: value })} placeholder="Organization or institution" />
                    <Field label="Issue date" value={item.date ?? ""} onChange={(value) => updateCertificate(item.id, { date: value })} placeholder="Month and year" />
                    <Field label="Credential ID" value={item.credentialId ?? ""} onChange={(value) => updateCertificate(item.id, { credentialId: value })} placeholder="Optional" />
                    <TextAreaField label="Description" value={item.description ?? ""} onChange={(value) => updateCertificate(item.id, { description: value })} placeholder="What this credential recognizes" rows={3} wide />
                    <Field label="Credential URL" value={item.credentialUrl ?? ""} onChange={(value) => updateCertificate(item.id, { credentialUrl: value })} placeholder="https://..." wide />
                    <Field label="Image URL" value={item.imageUrl ?? ""} onChange={(value) => updateCertificate(item.id, { imageUrl: value })} placeholder="Optional image address" wide />
                    <label className="admin-upload-field">
                      <span><ImagePlus size={17} /> Certificate image</span>
                      <small>{uploadingId === item.id ? "Uploading..." : item.imageUrl ? "Replace image" : "Choose an image"}</small>
                      <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingId === item.id} onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadCertificate(file, item.id); event.currentTarget.value = ""; }} />
                    </label>
                    {item.imageUrl && <div className="admin-image-preview"><img src={item.imageUrl} alt={`Preview for ${item.title || "certificate"}`} /><span>Image preview</span></div>}
                    <Field label="Display order" type="number" value={String(item.order ?? index + 1)} onChange={(value) => updateCertificate(item.id, { order: Number(value) || 0 })} />
                  </div>
                ) : (
                  <div className="admin-record-summary">
                    {item.description && <p>{item.description}</p>}
                    <div>{item.date && <span>{item.date}</span>}{item.credentialId && <span>ID: {item.credentialId}</span>}</div>
                    {item.credentialUrl && <a href={item.credentialUrl} target="_blank" rel="noreferrer" className="admin-record-link">Open credential <ArrowUpRight size={13} /></a>}
                    {item.imageUrl && <div className="admin-record-thumb"><img src={item.imageUrl} alt={`Preview for ${item.title || "certificate"}`} /></div>}
                  </div>
                )}
              </article>)}
              <button type="button" className="admin-add-card" onClick={addCertificate}><Plus size={16} /> Add certificate</button>
            </section>}

            {tab === "projects" && <section className="admin-panel" aria-label="Manage projects">
              {(!content.projects || content.projects.length === 0) && <EmptyState icon={<FolderGit2 size={19} />} title="No manual projects added" detail="Add a project or connect GitHub discovery to populate the public list." />}
              {(content.projects ?? []).map((item, index) => <article key={item.id} className="admin-content-card admin-record-card">
                <div className="admin-record-head">
                  <span className="admin-record-index">{String(index + 1).padStart(2, "0")}</span>
                  <div className="admin-record-title"><h2>{item.name || "New project"}</h2><p>{item.language || "Project"}</p></div>
                  <div className="admin-record-actions">
                    {editingProjectId === item.id ? (
                      <button type="button" className="admin-record-update" onClick={async () => { if (await saveContent()) setEditingProjectId(null); }} disabled={busy === "save"}><Check size={15} /><span>Update</span></button>
                    ) : (
                      <button type="button" className="admin-record-edit" onClick={() => setEditingProjectId(item.id)}><Pencil size={15} /><span>Edit</span></button>
                    )}
                    <button type="button" className="admin-square" onClick={() => updateProject(item.id, { visible: item.visible === false })} aria-label={item.visible === false ? "Show project" : "Hide project"}>{item.visible === false ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                    <button type="button" className="admin-delete" onClick={() => setContent((current) => ({ ...current, projects: (current.projects ?? []).filter((entry) => entry.id !== item.id) }))} aria-label="Delete project"><Trash2 size={16} /></button>
                  </div>
                </div>
                {item.visible === false && <p className="admin-hidden-note">Hidden from the public portfolio</p>}
                {editingProjectId === item.id ? (
                  <div className="admin-form-grid">
                    <Field label="Project name" value={item.name} onChange={(value) => updateProject(item.id, { name: value })} placeholder="Project name" />
                    <Field label="Language" value={item.language || ""} onChange={(value) => updateProject(item.id, { language: value })} placeholder="React, Next.js, Python..." />
                    <TextAreaField label="Description" value={item.description || ""} onChange={(value) => updateProject(item.id, { description: value })} placeholder="What this project does" rows={3} wide />
                    <Field label="Live URL" value={item.productionUrl || ""} onChange={(value) => updateProject(item.id, { productionUrl: value })} placeholder="https://..." wide />
                    <Field label="GitHub URL" value={item.htmlUrl || ""} onChange={(value) => updateProject(item.id, { htmlUrl: value })} placeholder="https://github.com/..." wide />
                    <Field label="Preview image URL" value={item.screenshotUrl || ""} onChange={(value) => updateProject(item.id, { screenshotUrl: value })} placeholder="https://..." wide />
                    <Field label="Topics" value={(item.topics ?? []).join(", ")} onChange={(value) => updateProject(item.id, { topics: value.split(",").map((entry) => entry.trim()).filter(Boolean) })} placeholder="web app, portfolio, API" wide />
                    <Field label="Display order" type="number" value={String(item.order ?? index + 1)} onChange={(value) => updateProject(item.id, { order: Number(value) || 0 })} />
                  </div>
                ) : (
                  <div className="admin-record-summary">
                    {item.description && <p>{item.description}</p>}
                    <div>{item.productionUrl && <span>Live project</span>}{item.htmlUrl && <span>Source code</span>}{item.topics?.map((topic) => <span key={topic}>{topic}</span>)}</div>
                  </div>
                )}
              </article>)}
              <button type="button" className="admin-add-card" onClick={addProject}><Plus size={16} /> Add project</button>
            </section>}

            {tab === "about" && <section className="admin-content-card admin-about-panel" aria-label="Edit about section">
              <div className="admin-form-grid">
                <Field label="Eyebrow" value={content.about.eyebrow} onChange={(value) => setContent((current) => ({ ...current, about: { ...current.about, eyebrow: value } }))} placeholder="About me" />
                <Field label="Headline" value={content.about.title} onChange={(value) => setContent((current) => ({ ...current, about: { ...current.about, title: value } }))} placeholder="Your professional title" />
                <TextAreaField label="About text" value={content.about.body} onChange={(value) => setContent((current) => ({ ...current, about: { ...current.about, body: value } }))} placeholder="Introduce yourself, your work, and what matters to you" rows={10} wide />
              </div>
              <div className="admin-about-preview"><span>LIVE PREVIEW</span><h2>{content.about.title || "Your headline"}</h2><p>{content.about.body || "Your introduction will appear here as you write."}</p></div>
            </section>}

            {tab === "messages" && <section className="admin-panel" aria-label="Contact messages">
              {messages.length === 0 && <EmptyState icon={<Mail size={19} />} title="Your inbox is clear" detail="New contact form messages will appear here." />}
              {messages.map((message) => <article key={message.id} className="admin-content-card admin-message-card">
                <div className="admin-message-head"><div><h2>{message.name}</h2><a href={`mailto:${message.email}`}>{message.email}</a></div><time dateTime={message.created_at}>{formatDate(message.created_at)}</time></div>
                <p>{message.message}</p>
                <div className="admin-message-actions"><a className="admin-secondary" href={`mailto:${message.email}`}>Reply by email <ArrowUpRight size={14} /></a><button type="button" className="admin-delete" onClick={() => void deleteMessage(message)} aria-label={`Delete message from ${message.name}`}><Trash2 size={16} /> Delete</button></div>
              </article>)}
            </section>}

            <div className="admin-savebar">
              <div>{notice && <NoticeView notice={notice} />}</div>
              <button type="button" onClick={saveContent} disabled={busy === "save"} className="admin-primary"><Save size={16} />{busy === "save" ? "Publishing..." : "Publish changes"}</button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", wide = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; wide?: boolean }) {
  return <label className={`admin-field ${wide ? "admin-field-wide" : ""}`}><span>{label}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="admin-input" /></label>;
}

function TextAreaField({ label, value, onChange, placeholder, rows, wide = false }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; rows: number; wide?: boolean }) {
  return <label className={`admin-field ${wide ? "admin-field-wide" : ""}`}><span>{label}</span><textarea rows={rows} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="admin-input admin-textarea" /></label>;
}

function SkillsPicker({ skills, onChange }: { skills: string[]; onChange: (skills: string[]) => void }) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const normalizedQuery = query.trim().toLowerCase();
  const suggestions = normalizedQuery.length < 2
    ? []
    : skillSuggestions
      .filter((skill) => skill.toLowerCase().includes(normalizedQuery) && !skills.some((current) => current.toLowerCase() === skill.toLowerCase()))
      .slice(0, 7);

  function addSkills(values: string[]) {
    const knownSkills = new Set(skills.map((skill) => skill.trim().toLowerCase()));
    const additions = values.map((skill) => skill.trim()).filter((skill) => {
      const key = skill.toLowerCase();
      if (!key || knownSkills.has(key)) return false;
      knownSkills.add(key);
      return true;
    });
    if (additions.length) onChange([...skills, ...additions]);
  }

  function chooseSkill(skill: string) {
    addSkills([skill]);
    setQuery("");
    setActiveIndex(0);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && suggestions.length) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      chooseSkill(suggestions[activeIndex] ?? query);
    } else if (event.key === ",") {
      event.preventDefault();
      addSkills(query.split(","));
      setQuery("");
      setActiveIndex(0);
    } else if (event.key === "Backspace" && !query && skills.length) {
      onChange(skills.slice(0, -1));
    }
  }

  function handleInput(value: string) {
    const pieces = value.split(",");
    if (pieces.length > 1) {
      addSkills(pieces.slice(0, -1));
      setQuery(pieces[pieces.length - 1].trimStart());
    } else {
      setQuery(value);
    }
    setActiveIndex(0);
  }

  return (
    <div className="admin-field admin-skills-field">
      <label htmlFor="portfolio-skills-input"><span>Portfolio skills</span></label>
      <div className="admin-skill-picker">
        {skills.map((skill) => (
          <span className="admin-skill-chip" key={skill}>
            {skill}
            <button type="button" onClick={() => onChange(skills.filter((current) => current !== skill))} aria-label={`Remove ${skill}`}><X size={12} /></button>
          </span>
        ))}
        <input
          id="portfolio-skills-input"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls="portfolio-skills-suggestions"
          aria-activedescendant={suggestions.length ? `portfolio-skill-option-${activeIndex}` : undefined}
          value={query}
          onChange={(event) => handleInput(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={skills.length ? "Add another skill..." : "Type py to find Python, then select"}
          className="admin-skill-input"
          autoComplete="off"
        />
      </div>
      {suggestions.length > 0 && (
        <div id="portfolio-skills-suggestions" className="admin-skill-suggestions" role="listbox" aria-label="Skill suggestions">
          {suggestions.map((skill, index) => (
            <button id={`portfolio-skill-option-${index}`} key={skill} type="button" role="option" aria-selected={index === activeIndex} className={index === activeIndex ? "is-active" : ""} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseSkill(skill)}>
              <span>{skill}</span><Plus size={13} />
            </button>
          ))}
        </div>
      )}
      <small className="admin-skills-hint">Select a suggestion, press Enter, or separate multiple skills with commas.</small>
    </div>
  );
}

function NoticeView({ notice }: { notice: Exclude<Notice, null> }) {
  return <p className={`admin-notice admin-notice-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"} aria-live="polite">{notice.kind === "success" ? <Check size={15} /> : null}{notice.text}</p>;
}

function EmptyState({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return <div className="admin-empty-state"><span>{icon}</span><h2>{title}</h2><p>{detail}</p></div>;
}

function tabDescription(tab: AdminTab) {
  if (tab === "tv") return "Customize the TV wallpaper, CV destination, and skills channel.";
  if (tab === "experience") return "Shape the roles and projects that tell your professional story.";
  if (tab === "certificates") return "Keep credentials, images, and verification links together.";
  if (tab === "projects") return "Add manual projects or manage the projects shown alongside GitHub discovery.";
  if (tab === "messages") return "Read and manage notes sent through your contact form.";
  return "Refine the introduction visitors see on your portfolio.";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}