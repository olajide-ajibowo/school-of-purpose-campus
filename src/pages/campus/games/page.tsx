import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import PurposeRacer from "./purpose-racer.tsx";
import PurposeCity from "./purpose-city.tsx";
import TicTacToe from "./tic-tac-toe.tsx";
import BibleQuiz from "./bible-quiz.tsx";
import PurposeQuest from "./purpose-quest.tsx";
import WordChallenge from "./word-challenge.tsx";
import BlueprintExperience from "./experience/blueprint-experience.tsx";

export default function GameCentrePage() {
  return (
    <div className="space-y-6">
      <div>
        <Link to="/campus" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Campus
        </Link>
        <h1 className="text-3xl font-semibold">Game Centre</h1>
        <p className="text-muted-foreground">Take a break between classes. Games are single-player or share one device, and only your own personal bests are kept.</p>
      </div>
      <Tabs defaultValue="city">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger className="h-auto whitespace-normal py-2" value="ttt">Tic-Tac-Toe</TabsTrigger>
          <TabsTrigger className="h-auto whitespace-normal py-2" value="quiz">Bible Quiz Arena</TabsTrigger>
          <TabsTrigger className="h-auto whitespace-normal py-2" value="quest">Purpose Quest</TabsTrigger>
          <TabsTrigger className="h-auto whitespace-normal py-2" value="word">Word and Scripture</TabsTrigger>
          <TabsTrigger className="h-auto whitespace-normal py-2" value="experience">Blueprint Experience</TabsTrigger>
          <TabsTrigger className="h-auto whitespace-normal py-2" value="racer">Purpose Racer</TabsTrigger>
          <TabsTrigger className="h-auto whitespace-normal py-2" value="city">Purpose City</TabsTrigger>
        </TabsList>
        <TabsContent value="ttt" className="pt-4"><TicTacToe /></TabsContent>
        <TabsContent value="quiz" className="pt-4"><BibleQuiz /></TabsContent>
        <TabsContent value="quest" className="pt-4"><PurposeQuest /></TabsContent>
        <TabsContent value="word" className="pt-4"><WordChallenge /></TabsContent>
        <TabsContent value="experience" className="pt-4"><BlueprintExperience /></TabsContent>
        <TabsContent value="racer" className="pt-4"><PurposeRacer /></TabsContent>
        <TabsContent value="city" className="pt-4"><PurposeCity /></TabsContent>
      </Tabs>
    </div>
  );
}
