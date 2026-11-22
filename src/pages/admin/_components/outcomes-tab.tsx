import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import SubmissionsPanel from "./outcomes/submissions-panel.tsx";
import CapstonePanel from "./outcomes/capstone-panel.tsx";
import RoutinePromptsPanel from "./outcomes/routine-prompts-panel.tsx";

// Course outcome tasks, final portfolios and (admins only) routine check-in prompts.
export default function OutcomesTab({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Tabs defaultValue="submissions" className="space-y-2">
      <TabsList>
        <TabsTrigger value="submissions">Course tasks</TabsTrigger>
        <TabsTrigger value="capstone">Capstone</TabsTrigger>
        {isAdmin && <TabsTrigger value="routine">Routine prompts</TabsTrigger>}
      </TabsList>
      <TabsContent value="submissions"><SubmissionsPanel /></TabsContent>
      <TabsContent value="capstone"><CapstonePanel /></TabsContent>
      {isAdmin && <TabsContent value="routine"><RoutinePromptsPanel /></TabsContent>}
    </Tabs>
  );
}
