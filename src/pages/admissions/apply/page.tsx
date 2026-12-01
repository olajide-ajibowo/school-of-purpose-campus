import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Authenticated, AuthLoading, Unauthenticated, useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { ArrowLeft, CheckCircle2, ClipboardCheck, FileText, Hourglass, MessageCircle, ShieldCheck, Sparkles, UserRound, XCircle } from "lucide-react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { toast } from "sonner";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { AGREEMENTS, EMPTY_ADMISSION, GUARDIAN_CONSENT_TEXT, HOW_HEARD, admissionSchema, type AdmissionValues } from "../_lib/admission-form.ts";
import InterviewPicker from "./_components/interview-picker.tsx";

const CARD = "rounded-2xl border border-foreground/10 bg-card/80 p-5 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.22)] backdrop-blur-xl sm:p-6";

type Known = Pick<AdmissionValues, "fullName" | "email" | "phone" | "whatsapp" | "country">;
type TextField = keyof Omit<AdmissionValues, "agreements" | "howHeard" | "age" | "guardianConsent">;

function Section({ icon: Icon, title, children, aside }: { icon: typeof UserRound; title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className={cn(CARD, "space-y-5")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" /></span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function TextInput({ form, name, label, placeholder, type = "text", optional }: { form: UseFormReturn<AdmissionValues>; name: TextField; label: string; placeholder: string; type?: string; optional?: boolean }) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}{optional && <span className="font-normal text-muted-foreground"> (optional)</span>}</FormLabel>
          <FormControl><Input type={type} placeholder={placeholder} {...field} /></FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

function AdmissionForm({ cohortId, known, onDone }: { cohortId: Id<"cohorts">; known: Known; onDone: () => void }) {
  const submit = useMutation(api.academics.admission.submit);
  const form = useForm<AdmissionValues>({ resolver: zodResolver(admissionSchema), defaultValues: EMPTY_ADMISSION });
  const hasKnown = Object.values(known).some(Boolean);
  const phone = useWatch({ control: form.control, name: "phone" });
  const age = useWatch({ control: form.control, name: "age" });

  // Only fills empty boxes, so anything the student already typed is kept.
  const fillSaved = () => {
    let filled = 0;
    for (const [key, value] of Object.entries(known) as [keyof Known, string][]) {
      if (value && !form.getValues(key).trim()) {
        form.setValue(key, value, { shouldValidate: true, shouldDirty: true });
        filled++;
      }
    }
    toast.success(filled ? "Your saved details are filled in. Change anything that is out of date." : "Your details are already filled in.");
  };

  const onSubmit = async (values: AdmissionValues) => {
    try {
      const { age: ageGroup, guardianName, guardianPhone, guardianEmail, guardianConsent, ...rest } = values;
      const minor = ageGroup === "minor";
      await submit({
        cohortId,
        ...rest,
        isAdult: !minor,
        ...(minor ? { guardianName, guardianPhone, guardianEmail: guardianEmail || undefined, guardianConsent } : {}),
        occupation: values.occupation || undefined,
        church: values.church || undefined,
        howHeard: values.howHeard || undefined,
        otherInfo: values.otherInfo || undefined,
      });
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <Section
          icon={UserRound}
          title="Your details"
          aside={hasKnown && (
            <Button type="button" size="sm" variant="secondary" onClick={fillSaved}>
              <Sparkles className="size-4" /> Use my saved details
            </Button>
          )}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput form={form} name="fullName" label="Full name" placeholder="Grace Adeyemi" />
            <TextInput form={form} name="email" label="Email" type="email" placeholder="grace@example.com" />
            <TextInput form={form} name="phone" label="Phone number" type="tel" placeholder="+234 801 234 5678" />
            <FormField
              control={form.control}
              name="whatsapp"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel>WhatsApp number</FormLabel>
                    {phone.trim() && field.value !== phone && (
                      <button type="button" className="cursor-pointer text-xs font-medium text-primary hover:underline" onClick={() => form.setValue("whatsapp", phone, { shouldValidate: true })}>
                        Same as phone
                      </button>
                    )}
                  </div>
                  <FormControl><Input type="tel" placeholder="+234 801 234 5678" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <TextInput form={form} name="country" label="Country" placeholder="Nigeria" />
            <TextInput form={form} name="occupation" label="Occupation" placeholder="Teacher" optional />
          </div>
        </Section>

        <Section icon={MessageCircle} title="A little more about you">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput form={form} name="church" label="Faith community" placeholder="Church, mosque, fellowship, or leave blank" optional />
            <FormField
              control={form.control}
              name="howHeard"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>How did you hear about us? <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger className="w-full"><SelectValue placeholder="Choose one" /></SelectTrigger></FormControl>
                    <SelectContent>{HOW_HEARD.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="otherInfo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Anything else we should know? <span className="font-normal text-muted-foreground">(optional)</span></FormLabel>
                <FormControl><Textarea rows={4} placeholder="What you hope to gain, your availability, or any support you need" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Section>

        <Section icon={ShieldCheck} title="Your age">
          <FormField
            control={form.control}
            name="age"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Are you 18 or older?</FormLabel>
                <div role="radiogroup" aria-label="Are you 18 or older?" className="grid gap-2 sm:grid-cols-2">
                  {([["adult", "Yes, I am 18 or older"], ["minor", "No, I am under 18"]] as const).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === value}
                      onClick={() => field.onChange(value)}
                      className={cn("cursor-pointer rounded-xl border p-3 text-left text-sm font-medium transition-colors hover:bg-muted/60", field.value === value && "border-primary/50 bg-primary/5")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
          {age === "minor" && (
            <div className="space-y-4 rounded-xl border border-dashed p-4">
              <p className="text-sm text-muted-foreground">Please fill this in with your parent or legal guardian. We may call them to confirm before your interview.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput form={form} name="guardianName" label="Parent or guardian's full name" placeholder="Mrs Ada Okafor" />
                <TextInput form={form} name="guardianPhone" label="Their phone number" placeholder="+234 801 234 5678" type="tel" />
                <TextInput form={form} name="guardianEmail" label="Their email" placeholder="ada@example.com" type="email" optional />
              </div>
              <FormField
                control={form.control}
                name="guardianConsent"
                render={({ field }) => (
                  <FormItem>
                    <label className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/60", field.value && "border-primary/50 bg-primary/5")}>
                      <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={(c) => field.onChange(c === true)} />
                      <span className="space-y-0.5">
                        <span className="block text-sm font-semibold">Parent or guardian's consent</span>
                        <span className="block text-sm text-muted-foreground">{GUARDIAN_CONSENT_TEXT}</span>
                      </span>
                    </label>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}
        </Section>

        <Section icon={ClipboardCheck} title="Agreements">
          <FormField
            control={form.control}
            name="agreements"
            render={({ field }) => (
              <FormItem className="gap-3">
                {AGREEMENTS.map((a) => {
                  const on = field.value.includes(a.key);
                  return (
                    <label key={a.key} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/60", on && "border-primary/50 bg-primary/5")}>
                      <Checkbox
                        className="mt-0.5"
                        checked={on}
                        onCheckedChange={(c) => field.onChange(c ? [...field.value, a.key] : field.value.filter((k) => k !== a.key))}
                      />
                      <span className="space-y-0.5">
                        <span className="block text-sm font-semibold">{a.title}</span>
                        <span className="block text-sm text-muted-foreground">{a.text}</span>
                      </span>
                    </label>
                  );
                })}
                <FormMessage />
                <p className="text-xs text-muted-foreground">
                  Read how we look after your details in the{" "}
                  <Link to="/policies/privacy" target="_blank" className="font-medium text-primary underline">Privacy Policy</Link>.
                </p>
              </FormItem>
            )}
          />
        </Section>

        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? <><Spinner /> Submitting...</> : "Submit admission form"}
        </Button>
      </form>
    </Form>
  );
}

type Prefill = NonNullable<FunctionReturnType<typeof api.academics.admission.prefill>>;

function Done({ data, title, onEdit, cohortId }: { data: Prefill; title: string; onEdit: () => void; cohortId: Id<"cohorts"> }) {
  const { status, letters } = data;
  const view =
    status === "admitted"
      ? { icon: <CheckCircle2 className="mx-auto size-12 text-chart-2" />, heading: "Your admission is final", body: `Congratulations! Following your interview, your admission to the ${title} is confirmed. Your final admission letter has been emailed to you and can be viewed below.` }
      : status === "approved"
        ? { icon: <CheckCircle2 className="mx-auto size-12 text-chart-2" />, heading: "Provisional admission", body: `Congratulations! You have been given provisional admission to ${title}. Your provisional letter has been emailed to you. Please book your admission interview below. After the interview, the school will issue your final admission letter.` }
        : status === "declined"
          ? { icon: <XCircle className="mx-auto size-12 text-destructive" />, heading: "Not approved this time", body: data.declineReason ? `Reason: ${data.declineReason}` : "Your admission form was not approved this time." }
          : status === "withdrawn"
            ? { icon: <XCircle className="mx-auto size-12 text-destructive" />, heading: "Your admission was withdrawn", body: data.withdrawReason ? `Reason: ${data.withdrawReason}` : "The school has withdrawn your admission to this intake." }
          : status === "submitted"
            ? { icon: <Hourglass className="mx-auto size-12 text-primary" />, heading: data.repeat ? "Request to repeat received" : "Form received", body: data.repeat ? `Your request to repeat the classes with ${data.cohort.name} is with the admissions team. We will email you as soon as it is approved.` : `Thank you. Your admission form for ${title} is with the admissions team. Once it is approved you will receive a provisional admission letter by email.` }
            : { icon: <CheckCircle2 className="mx-auto size-12 text-chart-2" />, heading: "You are enrolled", body: `You are already enrolled in ${title}. Please fill in the admission form so the school has your contact details.` };
  const admittedAny = status === "approved" || status === "admitted";
  const closed = status === "declined" || status === "withdrawn";
  const canLearn = data.enrolled || admittedAny;
  const shown = [letters.final, letters.provisional].filter((l) => l?.pdfUrl);
  const preparing = admittedAny && [letters.provisional, letters.final].some((l) => l && !l.pdfUrl);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: "easeOut" }} className={cn(CARD, "space-y-4 text-center")}>
      {view.icon}
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold">{view.heading}</h2>
        <p className="text-muted-foreground">{view.body}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {shown.map((l, i) => l?.pdfUrl && (
          <Button key={l.kind} asChild variant={i === 0 ? "default" : "secondary"}>
            <FileLink url={l.pdfUrl} name={l.kind === "final" ? "Final admission letter" : "Provisional admission letter"} kind="pdf">
              <FileText className="size-4" /> {l.kind === "final" ? "View final admission letter" : "View provisional letter"}
            </FileLink>
          </Button>
        ))}
        {closed && data.cohort.isOpen && <Button onClick={onEdit}>Reapply for this intake</Button>}
        {canLearn && !closed && <Button asChild variant={shown.length ? "secondary" : "default"}><Link to="/learn">Start learning</Link></Button>}
        <Button asChild variant="secondary"><Link to="/admissions">Back to admissions</Link></Button>
        {data.cohort.isOpen && !closed && !data.repeat && (
          <Button variant={status ? "ghost" : "default"} onClick={onEdit}>{status ? "Update my details" : "Fill in the form"}</Button>
        )}
      </div>
      {closed && (
        <p className="mx-auto max-w-prose text-sm text-muted-foreground">
          You are welcome to reapply. {data.cohort.isOpen ? "Reapplying sends your updated form back to the admissions team for this intake. " : "This intake is closed now. "}
          You can also choose another intake on the <Link to="/admissions" className="text-primary underline">Admissions page</Link>, or contact the school if you have questions.
        </p>
      )}
      {preparing && <p className="text-xs text-muted-foreground">Your letter is being prepared. It will appear here in a moment.</p>}
      {status && !closed && status !== "admitted" && !data.repeat && <InterviewPicker cohortId={cohortId} />}
    </motion.div>
  );
}

function ApplyInner({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const data = useQuery(api.academics.admission.prefill, { cohortId });
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [editing, setEditing] = useState(params.get("reapply") === "1");
  if (data === undefined) return <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>;
  if (data === null) {
    return (
      <div className={cn(CARD, "space-y-3 text-center")}>
        <p className="font-semibold">This cohort could not be found.</p>
        <Button variant="secondary" onClick={() => navigate("/admissions")}>See open cohorts</Button>
      </div>
    );
  }
  const title = data.programmeTitle || data.cohort.name;
  if (!editing && (data.submitted || data.enrolled)) return <Done data={data} title={title} cohortId={cohortId} onEdit={() => setEditing(true)} />;
  if (!data.cohort.isOpen) {
    return (
      <div className={cn(CARD, "space-y-3 text-center")}>
        <p className="font-semibold">Admissions for this cohort are closed.</p>
        <Button asChild variant="secondary"><Link to="/admissions">See open cohorts</Link></Button>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div className={cn(CARD, "flex flex-wrap items-center justify-between gap-3 border-t-4 border-t-primary")}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{data.cohort.name}</p>
          <p className="text-lg font-semibold">{title}</p>
        </div>
        <p className="text-sm text-muted-foreground">{data.cohort.startDate} to {data.cohort.endDate}</p>
      </div>
      <AdmissionForm cohortId={cohortId} known={data.known} onDone={() => { setEditing(false); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </div>
  );
}

export default function ApplyPage() {
  const { cohortId } = useParams<{ cohortId: string }>();
  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <Link to="/admissions" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Admissions</Link>
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold text-balance">Admission form</h1>
        <p className="text-muted-foreground">It takes about two minutes. Fields marked optional can be left blank.</p>
      </div>
      <AuthLoading><Skeleton className="h-64 rounded-2xl" /></AuthLoading>
      <Unauthenticated>
        <div className={cn(CARD, "space-y-3 text-center")}>
          <p className="font-semibold">Sign in to fill in your admission form</p>
          <p className="text-sm text-muted-foreground">Your answers are saved to your student account.</p>
          <div className="flex justify-center"><SignInButton /></div>
        </div>
      </Unauthenticated>
      <Authenticated>{cohortId && <ApplyInner cohortId={cohortId as Id<"cohorts">} />}</Authenticated>
    </div>
  );
}
