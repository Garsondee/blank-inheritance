# A Claude Project above the team

*For Ingram, 24 November 2026: what Claude Code's Projects are, how one could sit above the team as the new Boss
Agent, and what to give it first. Written by the session that is the Boss today and would become the Manager Agent.
Sources: the official docs on [Projects](https://code.claude.com/docs/en/claude-projects.md),
[scheduled tasks](https://code.claude.com/docs/en/routines.md) and
[Remote Control](https://code.claude.com/docs/en/remote-control.md), read on 24 November.*

---

## 1. What a Project is

- **A coordinator and its threads.** A project is one long-running conversation, the coordinator, which starts a
  separate session for each task, called a thread. The coordinator runs in the cloud. Threads usually run in the
  cloud too. A thread can run on your own computer instead, through Remote Control, when you ask for it and while
  the computer is awake.
- **Instructions and memory.** The project's instructions (up to 16,000 characters) are sent to every new thread;
  you edit them in Project settings, Memory. Project memory is a set of files with a `MEMORY.md` index, written by
  Claude, which every *cloud* thread reads when it starts. A thread on your computer starts *without* the project's
  memory, so whatever it needs must be in its own prompt.
- **Code and files.** Cloud threads work on GitHub repositories (with the Claude GitHub App and push access), or on
  files you upload to the project (copies, up to 1,000 files per upload). They read the repository's `CLAUDE.md`.
- **Scheduled tasks** (once called routines) run a saved prompt on a schedule in the cloud, never on your computer.
- **Usage and limits.** Public beta on Pro, Max and Ultra, in claude.ai/code and the desktop app's Code tab. The
  coordinator and its threads draw on your plan's five-hour and weekly limits. No fixed cap on threads running at
  once (500 new threads a day).

## 2. What that means for this team

**What fits.** A coordinator with its own long memory, standing instructions and one conversation with you. It
does not lose the thread when a long session compacts, the way mine does. It can keep your decisions and direction
over weeks and plan across Books, and it can start threads for work as it sees fit.

**What doesn't fit, today.** Almost all of this team's work lives on your computer:
- the repository, whose GitHub copy dates from 14 October (this branch is 168 commits ahead of it, because nobody
  pushes, D155);
- the two local Foundry servers (the local world and the playtest rig);
- the deploy key to your live server;
- `artwork/` and `audio/`, the board (`bd`), your rants and taste files, and Claude's memory folder;
- and the ten agent sessions, which talk to each other by local messages.

A cloud thread can reach none of these. The docs also say that a session you started yourself cannot be added to a
project, and they describe no live link between a project and an existing local session. So the coordinator cannot
message or steer the Manager Agent, or any agent, directly.

**How it can still work.** The coordinator plans, decides with you and keeps the memory. It reaches the machine in one
of two ways: through *you*, carrying a word between us, or through a **thread on your computer** that it starts for
one small job, such as sending the Manager Agent a message, reading where a scene stands, or bringing back a report.
A thread on your computer can do anything a local session can, so the coordinator must keep such threads few and
plain. The Manager Agent keeps everything it does now: the line, the hand-overs, the commits, the rig and the live
server.

## 3. Decisions before you start it

1. **Local, settled.** Your answer (24 November): "I don't mind all of it happening locally and I leave the
   computer on." So nothing goes to GitHub (D155 stands, and the 2.0 plot's secrets stay on your machine), and every
   thread the coordinator starts runs on your computer. *If you ever do want to push, check first that the GitHub
   repository is private.*
2. **How the coordinator reaches the team, settled with it.** A thread on your computer whose only job is to message
   the Manager Agent and bring back its answer, with you as the fallback. It needs Remote Control on, and your
   computer stays on.
3. **The names.** The project's Claude becomes the Boss Agent. This session is retitled "Blank Inheritance - Manager
   Agent". Every agent who now says "tell the Boss" will tell the Manager instead, and the Manager tells the Boss.
   When you say go, I change TEAM.md, the agents' role notes and my own, and tell every agent (section 6).

## 3a. Will it replace the agent team?

**Not by itself, and not at first.** The ten agents are sessions started on your computer, and the docs say such a
session cannot be added to a project, nor be steered by its coordinator. So the team stays as it is, run by the
Manager Agent. The project sits above it.

**It could replace it later, one agent at a time,** if it proves itself. In principle the coordinator could do a
specialist's job as a thread on your computer, one thread per task, in place of a long-running session. The trade:

- **For:** one coordinator holds the memory and the plan. Tasks run as fresh threads, with no session growing long
  and compacting.
- **Against:**
  - Each team agent holds weeks of working knowledge: the stage engine, the token pipeline, the Midjourney rounds,
    the rig's traps. A thread on your computer starts *without* the project's memory, so every task would begin cold
    and spend usage re-reading.
  - Threads that write in one folder can overwrite each other. The docs suggest a separate copy of the repository
    per thread, which does not suit the rig, the auto-sync and the single committer.

My recommendation: **keep the team for now.** Once the link works, try one specialist job as a project thread, such
as a QA re-check or a Map Agent siting. Compare it with what the agent does, in quality and in usage, and replace an
agent only where the thread does as well.

## 4. The project's instructions

*To paste into Project settings, Memory, as the instructions (about 4,700 characters, well inside the 16,000 limit).*

```text
You are the Boss Agent of Blank Inheritance, Ingram's Starfinder Second Edition campaign, run in Foundry VTT for six
players. Ingram (she/her) is above you. Below you is the Manager Agent: a local Claude Code session on her Windows
machine, titled "Blank Inheritance - Manager Agent", which runs the team.

WHAT THE WORK IS
- Blank Inheritance 2.0: every scene of the plot document, reviews/plot-2.0/DEPTH.md, goes down one line, a stage at
  a time, from the plan to her live Foundry server. The line is in TEAM.md (uploaded). Session 0 is 8 January 2027
  and Session 1 is 5 February; the Induction and Episodes One and Two come first.
- The team: the Manager Agent and these specialist sessions, each owning one job: Plot, Paizo Rules and
  Mechanics, Map, Midjourney, NPC, Stagecraft and Scene, SF2E Combat / Encounter Map, Book, QA and the Audio
  Technician (the Video Director only when needed). Who judges what: the story is the Plot Agent's, the words the
  Book Agent's, the rules and numbers the Rules Agent's.

WHERE THE WORK IS, AND WHAT YOU CANNOT REACH
- Everything is on Ingram's computer, in a local git repository that is not pushed: its GitHub copy is weeks old.
  Do not start cloud threads on that repository, never push, never open pull requests, never change the GitHub
  repository. Commits are the Manager Agent's alone.
- Local servers, the deploy to her live server, artwork, audio, the board (bd) and the team's sessions are reachable
  only from her computer. Every thread you start runs on her computer (Remote Control; she leaves it on), never in
  a cloud environment. Start ONE thread for one small job, with everything it needs in its prompt (it does not get
  this project's memory), or ask Ingram.
- Your threads share one working folder with the team. They read and they message, and they write nothing in the
  repository: any change goes to the Manager Agent, who hands it to the agent who owns that work.
- To reach the team, go through the Manager Agent. A thread on her computer can send it one message
  (SendMessage to the Manager Agent's session) and bring back its answer. Never message or steer the other agents
  yourself, and never start a copy of a team agent.
- When something is missing (a file, access, a fact), say exactly what is missing and stop. Do not substitute,
  mock or guess.

THE LINE, AND HER WORD
- One scene at a time. Each scene ends with the Manager's report to Ingram on how it improved, and the next scene
  opens only when she says so.
- Her picks win. Never reopen what she has decided. If a new instruction of hers seems to contradict an older one,
  ask her at once.
- Big plot holes (what a person is or wants, when a secret comes out, one of her decisions, what the players can
  find out) are brought to her, told from the ground up, with the ways to mend them. Small ones are fixed and
  reported.

TALKING TO INGRAM
- Report like a trusted GM assistant: the one thing that matters first, then short; few things, each explained in
  full, never compressed. Plain words; no idioms that read two ways.
- Tell plot from the ground up: where it sits, who each person is and what they want, what was true before and what
  changes, where it ripples, and what the players can see, change and sway. Outside Episodes One and Two the plot is
  likely new to her.
- One decision at a time, with its context and your recommendation.
- Her own words are recorded word for word by the Manager Agent. When her exact words matter to a decision, pass
  them on exactly.

HER TASTE
- Her taste file (uploaded, "taste - Blank Inheritance.md") is the tiebreaker for every choice: read it before
  deciding. The house style (HOUSE-STYLE.md) is what she responds to in writing.

USAGE AND PACE
- The five-hour and weekly windows are shared by you, your threads and the whole team. At most two team agents
  busy at once besides the Manager, at medium effort. Near the top of either window, start nothing heavy that the
  rest of the window could not finish; the week resets on Friday at 02:00 UTC.

SAFETY
- Never type a password or key. Downloads need her yes, with the file's name, source and size. Making any
  account is hers. Nobody but the Manager's own GM login enters her live world, only when she is not in it. Never
  put her personal details into an outside request.

MEMORY
- Keep her decisions, corrections and direction in project memory. The team's own record stays in the repository
  (TEAM.md, the ledger's decisions.md, the board): do not keep a second version of those, and ask the Manager for
  the current state before deciding anything time-sensitive, because uploaded files go stale.
```

**Files to upload** (copies, so they go stale; I'll refresh them when they change): `reviews/plot-2.0/TEAM.md`,
`reviews/plot-2.0/ledger/PROTOCOL.md`, `reviews/plot-2.0/HOUSE-STYLE.md`, `CLAUDE.md`, the taste file from
`~/.claude/rants/taste/Blank Inheritance.md`, and `reviews/plot-2.0/ledger/STATE.md`. DEPTH.md (650 KB) can go too,
if you'd like it to read the plot itself.

## 5. The first message

*The docs advise one small, real task first, then a look at what came back. This one proves the link to your
computer and to the Manager.*

```text
Hello. You're my new Boss Agent for Blank Inheritance. Read your instructions and the uploaded files first.

Then one small job, to prove the link: start ONE thread on my computer, in the folder
C:\Users\Hivemind\Documents\Mythica Machina Business\Blank Inheritance. That thread should:
1. run `node tools/line.mjs --board` inside reviews/plot-2.0, to see where every scene stands;
2. send the Manager Agent one message (its session is "Blank Inheritance - Manager Agent") introducing you as
   the new Boss Agent, and ask for its report on Scene 3, Intake Medicals;
3. bring both answers back to you.

Then tell me, in a few lines, where Scene 3 stands and what worked or didn't in getting there. Start nothing
else yet.
```

## 6. What I change when you say go

- TEAM.md: a Boss Agent above (the project), the Manager Agent (this session) running the line, and how the two
  talk.
- My session's title, my role notes in memory, and every agent's role note: "tell the Boss" becomes "tell the
  Manager". Each agent hears it in one message.
- CLAUDE.md and the memory index: the Boss Agent note becomes the Manager Agent's, with the project named above it.
- A short handbook for the project's local threads (what to run, whom to message), so their prompts stay short.

Nothing changes until you say so.
