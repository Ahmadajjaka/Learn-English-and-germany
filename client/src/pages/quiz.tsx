import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { motion, AnimatePresence } from "framer-motion";
import { Timer, CheckCircle, XCircle } from "lucide-react";

// Mock Questions - In a real app, fetch these from the API based on user level
const QUESTIONS = [
  {
    id: 1,
    question: "How do you say 'Good Morning' in German?",
    options: ["Guten Tag", "Guten Morgen", "Gute Nacht", "Hallo"],
    correct: 1, // Index
  },
  {
    id: 2,
    question: "Translate: 'I would like a coffee.'",
    options: ["Ich will Kaffee.", "Ich möchte einen Kaffee.", "Kaffee bitte.", "Ich mag Kaffee."],
    correct: 1,
  },
  {
    id: 3,
    question: "What is the past tense of 'Go'?",
    options: ["Goed", "Gone", "Went", "Going"],
    correct: 2,
  },
  {
    id: 4,
    question: "Select the correct article for 'Haus' (House) in German:",
    options: ["Der", "Die", "Das", "Den"],
    correct: 2,
  },
  {
    id: 5,
    question: "Which word means 'Delicious'?",
    options: ["Lecker", "Schlecht", "Groß", "Klein"],
    correct: 0,
  }
];

export default function Quiz() {
  const [started, setStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [finished, setFinished] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  useEffect(() => {
    // Notify Telegram Web App we are ready
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready();
      window.Telegram.WebApp.expand();
    }
  }, []);

  useEffect(() => {
    if (started && !finished && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && !finished) {
      handleFinish();
    }
  }, [started, timeLeft, finished]);

  const handleStart = () => {
    setStarted(true);
    setTimeLeft(30);
  };

  const handleAnswer = (index: number) => {
    setSelectedAnswer(index);
    if (index === QUESTIONS[currentQuestion].correct) {
      setScore((prev) => prev + 1);
    }

    // Wait a bit then move to next
    setTimeout(() => {
      if (currentQuestion < QUESTIONS.length - 1) {
        setCurrentQuestion((prev) => prev + 1);
        setSelectedAnswer(null);
        setTimeLeft(30); // Reset timer per question? Or global? Let's do per question for this quiz style.
      } else {
        handleFinish();
      }
    }, 1000);
  };

  const handleFinish = () => {
    setFinished(true);
    if (window.Telegram?.WebApp) {
      // Send data back to bot if needed, or just close
      // window.Telegram.WebApp.sendData(JSON.stringify({ score, total: QUESTIONS.length }));
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
  };

  if (!started) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center p-4">
        <motion.div initial="hidden" animate="visible" variants={containerVariants}>
          <Card className="w-full max-w-md shadow-xl border-t-4 border-blue-500">
            <CardHeader className="text-center">
              <CardTitle className="text-3xl font-bold text-blue-900">Language Quiz</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center text-gray-600">
                <p className="mb-4">Test your skills with 5 quick questions!</p>
                <div className="flex justify-center items-center gap-2 text-blue-600 font-medium">
                  <Timer className="w-5 h-5" />
                  <span>30 seconds per question</span>
                </div>
              </div>
              <Button 
                className="w-full bg-blue-600 hover:bg-blue-700 text-lg py-6 rounded-xl shadow-lg hover:shadow-xl transition-all"
                onClick={handleStart}
              >
                Start Quiz 🚀
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center p-4">
        <motion.div initial="hidden" animate="visible" variants={containerVariants}>
          <Card className="w-full max-w-md shadow-xl text-center">
            <CardHeader>
              <CardTitle className="text-3xl font-bold text-blue-900">Quiz Complete! 🎉</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="py-8">
                <div className="text-6xl font-bold text-blue-600 mb-2">{score}/{QUESTIONS.length}</div>
                <p className="text-gray-500">Correct Answers</p>
              </div>
              <Button 
                className="w-full" 
                variant="outline"
                onClick={() => window.Telegram?.WebApp?.close()}
              >
                Close
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const question = QUESTIONS[currentQuestion];

  return (
    <div className="min-h-screen bg-slate-50 p-4 flex flex-col items-center">
      <div className="w-full max-w-md space-y-4">
        {/* Header */}
        <div className="flex justify-between items-center text-sm font-medium text-slate-500">
          <span>Question {currentQuestion + 1}/{QUESTIONS.length}</span>
          <div className="flex items-center gap-1 text-orange-500">
            <Timer className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </div>
        </div>

        {/* Progress Bar */}
        <Progress value={(currentQuestion / QUESTIONS.length) * 100} className="h-2" />

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="shadow-lg border-0 bg-white">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold text-slate-800 mb-6 leading-relaxed">
                  {question.question}
                </h2>

                <div className="space-y-3">
                  {question.options.map((option, idx) => {
                    let btnClass = "w-full justify-start text-left text-lg py-6 px-4 rounded-xl border-2 transition-all ";
                    if (selectedAnswer !== null) {
                      if (idx === question.correct) btnClass += "bg-green-50 border-green-500 text-green-700";
                      else if (idx === selectedAnswer) btnClass += "bg-red-50 border-red-500 text-red-700";
                      else btnClass += "border-slate-100 text-slate-400";
                    } else {
                      btnClass += "bg-white border-slate-100 hover:border-blue-200 hover:bg-blue-50 text-slate-700 shadow-sm";
                    }

                    return (
                      <Button
                        key={idx}
                        variant="ghost"
                        className={btnClass}
                        onClick={() => !selectedAnswer && handleAnswer(idx)}
                        disabled={selectedAnswer !== null}
                      >
                        <div className="flex items-center w-full">
                          <span className="flex-1">{option}</span>
                          {selectedAnswer !== null && idx === question.correct && <CheckCircle className="w-5 h-5 text-green-500" />}
                          {selectedAnswer !== null && idx === selectedAnswer && idx !== question.correct && <XCircle className="w-5 h-5 text-red-500" />}
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
