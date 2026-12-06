# InkMath: research

Collected 2026-12-06 by three research agents for [inkmath-design.md](inkmath-design.md). Each claim is tagged with how it was checked: [F] the source was read, [S] only a search summary was seen, [J] or [K] the agent's own judgement, not verified. Check an unverified item before quoting it to customers.

The curriculum objectives (242 of them, Years 1–6, with ids such as `y1.npv.count-to-100`) are in `games/inkmath/src/curricula/england-2014/objectives.json`. The links from objectives to ready-to-progress codes in that file are the agent's best fit, not the DfE's.

## Part 1: Research: how children learn maths well -> game design rules

Confidence tags: [F] fetched/read the source text; [S] seen in search summary only; [J] my judgement, no source found.

### 1. Design rules (rule | evidence | source)

1. Teach the concept before drilling it; fluency work only after many lessons on a concept. | WWC/IES: timed fluency activities "once students have been working on a concept over many lessons. Do not use timed activities to introduce". [F] | https://ies.ed.gov/ncee/WWC/Docs/PracticeGuide/WWC2021006-Math-PG.pdf
2. Build fluency as a goal in its own right (number bonds, then tables); automatic recall frees working memory for harder problems. | IES guide; NCETM Fluency idea ("more than recall" but recall frees mind). [F]/[S] | IES URL above; https://ncetm.org.uk/teaching-for-mastery/mastery-explained/five-big-ideas-in-teaching-for-mastery/
3. Use concrete -> picture -> symbol: show counters/ten-frames/bar models/number lines first, fade to bare numbers. | IES Rec 3 and 4 (representations, number lines) both rated strong; EEF KS2/3 Rec 2; EEF EY/KS1 "use manipulatives and representations". [F]/[S] | IES URL; https://dera.ioe.ac.uk/30457/1/KS2_KS3_Maths_Guidance_2017.pdf
4. Pick representations that expose structure (ten-frame, part-whole, bar model, array), and link each to the equation on screen. | NCETM "Representation and Structure". [S] | NCETM URL above
5. Vary one feature at a time while holding others fixed (e.g. 7+5, 7+6, 7+7) so the child notices the pattern. | NCETM "Variation". [S] | NCETM URL above
6. Mix in worked examples (solved problem shown, then child tries one; sometimes a wrong worked example to spot the error). | EEF KS2/3: strongest evidence for visual representations + worked examples; IES/Pashler: interleave worked examples with problems. [F]/[S] | EEF KS2/3 URL; https://ies.ed.gov/ncee/WWC/PracticeGuide/1
7. Retrieval over re-showing: ask, don't tell; make the child produce the answer from memory. | Dunlosky 2013: practice testing beats restudy, robust across tasks. EEF digital guidance: tech-supported retrieval/self-quizzing aids retention. [S] | https://educationendowmentfoundation.org.uk/education-evidence/guidance-reports/digital
8. Space and mix review: a fixed share of every session revisits older facts, including "mastered" ones; mix known and unknown facts. | IES Rec 1: mix previously and newly learned material, review earlier content. Fuchs tutoring mixed known/unknown + systematic review of mastered. [F]/[S] | IES URL; https://pmc.ncbi.nlm.nih.gov/articles/PMC2768320 (not read in full)
9. Interleave problem types once each is learned (not while first learning), so the child must choose the operation. | IES: mixed practice develops discrimination between operations. Caveat: interleaving effects can vanish or reverse (2023 review). [F]/[S] | IES URL; https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551
10. Easy-to-hard fact ordering: +1/doubles/bonds to 10 first; x0,x1,x10,x5,x2 before x6,x7,x8; keep easier facts in the mix as harder ones arrive. | IES Rec 6 step 1 gives this exact sequencing. [F] | IES URL
11. Teach strategies, not only answers (make-ten, count on from larger, near-doubles, 5x9 = 5x10 - 5) and show the strategy after a miss. | IES Rec 6 reminds students of "count on" before timed work; EEF KS2/3 mental strategies, rich network of facts. [F] | IES + EEF URLs above
12. Feedback after a wrong answer should explain, not just say "wrong": show the model (e.g. the counters/number line) and the correct answer, then re-ask a similar item later. | van der Kleij 2015 meta-analysis (computer feedback, 40 studies): elaborated feedback g 0.49, correct answer 0.32, right/wrong only 0.05; only 2 studies were primary age. Fraction study: only elaborated feedback beat none. [S] | https://pmc.ncbi.nlm.nih.gov/articles/PMC10923023 (one of the hits; confirm which paper before citing)
13. Be careful with feedback for children with moderate prior knowledge: feedback helped low-knowledge children but hurt accuracy for moderate-knowledge ones in one study. Keep feedback short, never block progress. [S, single study] | https://news.vanderbilt.edu/files/FyfeRittleJohnson2015_JEP.pdf
14. Keep timed elements short, optional-feeling and self-referenced ("beat your own score"), with real-time feedback and a gently rising difficulty. | IES Rec 6 (strong evidence, 27 studies): 1-5 minute activities, goals for improvement, graph own progress, game-like scoring; not whole-session timed worksheets. [F] | IES URL
15. Use games as the wrapper, but the maths must be the game action. | EEF KS2/3: games a recurring feature of promising interventions for primary children. EEF digital: tech helps only with a clear role; "unlikely to improve learning on its own". [F] | EEF KS2/3 + digital URLs
16. Make explanation and modelling part of the loop: short audio/animated "watch how" before the first try on any new skill. | EEF digital rec 2 (tech for explanations/modelling), IES Rec 1 systematic instruction (model, guided, independent). [S]/[F] | digital URL; IES URL
17. Teach mathematical language (more, fewer, equal, total, difference, sum) and say it consistently in audio and text. | IES Rec 2 (strong). [F] | IES URL
18. Add word-problem / "story" items with a visual (bar model, picture) and teach recognising problem type. | IES Rec 5 (strong); EEF KS2/3 Rec 3 (strategies for problem solving, bar model example). [F] | IES + EEF URLs
19. Support self-regulation: let the child see their own progress ("you know 6x now") and prompt a one-line reflection after hard items ("what worked?"). | EEF EY/KS1 headline recommendation (metacognition/self-regulation); EEF KS2/3 Rec 5 independence and motivation. [S]/[F] | https://educationendowmentfoundation.org.uk/news/eef-publishes-guidance-to-help-teachers-boost-maths/
20. Cover the whole curriculum map: align skills to DfE ready-to-progress criteria (6 strands, coded e.g. 1NPV-1, NF) as the content spine and track mastery per criterion. | DfE guidance June 2020, non-statutory. [S] | https://assets.publishing.service.gov.uk/media/6140b7008fa8f503ba3dc8d1/Maths_guidance_KS_1_and_2.pdf
21. Ages 5-7 input: big targets (>= 2 cm x 2 cm), tap preferred; if drag is used, always give a tap alternative (tap item, tap destination). | NN/g: 2x2 cm for young children; give both drag and tap. Anthony: simple gestures (tap, swipe) fine from age 4, complex ones hard to age 8; drag-drop fine for older kids. [S] | https://www.nngroup.com/articles/children-ux-physical-development/ ; https://www.nngroup.com/articles/touch-target-size/
22. Non-readers: every instruction, number and question is spoken aloud with a replay button; text is supplementary. | [J] follows from literacy level; no study fetched. The numerals-in-voice rule also supports vocabulary rule 17.
23. Answer input: for ages 5-7 prefer tapping from choices, tapping on a number line/ten-frame, or a large on-screen number pad (0-9, big delete, "go"); for 8+ use number pad with typed answer. Keep answer choice count small (2-4) at first. | [J] consistent with NN/g target sizes; no direct study on number-pad vs choices found.
24. Never lose progress or punish a wrong answer with lives/timeouts; wrong answer costs nothing but a short model and a retry. | Maths anxiety rule 25 below; EEF notes anxiety appears from KS1. [F] | EEF KS2/3 Box G
25. Teacher-parent view: show which criteria are secure, not points. [J]

### 2. Numbers

- Target accuracy: ~85% (error ~15%) is the learning-rate optimum in Wilson et al. 2019 (Nature Communications), derived for gradient-descent/binary tasks and tested on neural nets and animal learning; Wilson himself warns against applying it to classrooms. Use as a heuristic: aim ~80-90% correct on a rolling window. [S] https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579
- Timed activities: 1-5 minutes, embedded in a longer multi-component session (IES Rec 6). [F]
- Known:unknown fact ratio: a source cites ~9:1 known:new as a starting ratio for children with difficulties; varies by child. [S, secondary] https://link.springer.com/article/10.1007/s10864-017-9288-1 (unconfirmed which paper)
- Spacing: optimal gap rises with retention interval; Cepeda 2008 (adults, trivia facts): ~20-40% of the delay for a 1-week test, ~5-10% for a 1-year test. No children's math-fact interval found. Practical start [J]: new fact re-asked after minutes in-session, then next day, ~3 days, ~1 week, ~2-3 weeks, ~1 month; step back after a miss. https://pubmed.ncbi.nlm.nih.gov/19076480/
- New items per session: no sourced number. [J] 2-4 new facts/skills in a session, rest review; introduce a new topic only after "many weeks" of fluency on the prior one (IES says this for timed work). 
- Session length: no sourced number for ages 5-7 vs 9-11. [J] about 5-8 min (5-7 y) and 10-15 min (9-11) per sitting, with a natural end screen; shorter sittings repeated daily beat one long one (consistent with spacing).
- Times Tables Check (England, Year 4): 25 questions, 1 mark each, no pass mark; mean 19.8/25 in 2022 rising to ~20.2 (80.8%) by 2023; 37% full marks reported for 2025 (Tes). Per-question time limit not confirmed in my search (commonly cited as 6 s; verify on gov.uk). https://www.gov.uk/government/collections/multiplication-tables-check
- Digital game evidence: a small-scale 7-8 y arithmetic-fact game (n=97) reported ~7 months' progress equivalent in fluency [S, one study] https://frontiersin.org/article/10.3389/feduc.2019.00118/full ; DragonBox 12+/From Here to There RCT (n~1850, Grade 7 algebra) gains over active control, From Here to There effect ~0.135 [S; developer-linked authors] https://doaj.org/article/28d05a10d8ea487f80d0c3b6811e3e9d

### 3. Avoid (with evidence)

- Whole-session timed worksheets or speed-only play: IES says not recommended; timing is one short component. [F]
- Teaching a new concept under time pressure (IES). [F]
- Right/wrong-only feedback (effect ~0.05 vs 0.49 elaborated; mostly older learners). [S]
- Edtech used "on its own": EEF says a resource alone is unlikely to improve learning without good teaching; game must have a clear role. [F]
- Rewards unrelated to maths (decorative mini-games between questions): this is judgement [J]; EEF only says games help when integral to practice.
- Public leaderboards or time-based ranking for young children: [J]; maths anxiety appears as early as KS1 and loads working memory (EEF Box G). [F]
- Digital games not necessarily better than non-digital: one meta-analysis (Oztop 2022, 20 studies) found non-digital games more effective for primary maths [S]. Do not assume digital = better; maths content must carry the load.
- Drag-only interaction for 5-year-olds, small targets, text-only instructions for non-readers. [S]/[J]
- Praise for being "smart" or generic growth-mindset slogans as the main motivational tool (see debates). 
- Flashing-timers with big countdown bars on first exposure. [J, from anxiety debate]
- Gross-out or parasite themes are excluded for this channel by user rule (not pedagogy).

### 4. Open debates and recommended stance

1. Timed practice vs maths anxiety. Boaler (2012) argues timed tests cause early anxiety; NCTM says avoid timed tests. Counter: WWC rates timed fluency activities "strong" (27 studies), Fuchs study found speed practice beat untimed games over 16 weeks; a 2024 study found no anxiety difference between overt and covert timing (self-report only); KQED says no well-designed experiments show timed tests cause anxiety. Stance: use "soft timing" - hidden or gentle pace tracking, personal-best framing, 1-5 minute bursts, off by default for 5-7 y until accuracy is high, never a visible failing countdown; always an untimed mode. Evidence for both sides is thin; this is a hedge. [S] https://www.edweek.org/teaching-learning/do-timed-tasks-really-worsen-math-anxiety/2024/08
2. Growth mindset. Sisk 2018 (273 + 43 studies) found weak overall effects; Macnamara and Burgoyne 2023 argue positive results are rare/possibly spurious; Burnette 2022 reports mixed effects; Yeager et al. 2019 report heterogeneous effects (I did not retrieve that paper). Stance: skip mindset lectures; instead make "not yet" progress visible and let mastery data do the work. [S] https://pubmed.ncbi.nlm.nih.gov/29505339/
3. 85% rule in classrooms. Derived for simple binary learning tasks; authors caution. Stance: use as the default adaptive target, tune with our own data (A/B).
4. Interleaving and spacing generalise less than advertised: a 2023 review says none of the strategies always helps. Stance: interleave only after initial mastery; spaced review on by default; measure. [S] https://pmc.ncbi.nlm.nih.gov/articles/PMC10950551
5. Feedback for young children: evidence mostly adults/older kids and moderated by prior knowledge. Stance: short elaborated feedback after errors, A/B test with 5-7 y.
6. Branded apps (TTRS, NumBots): a 2024 academic critique says no formal effectiveness studies exist for TTRS; claims are vendor-sourced; I found no independent NumBots study. So "science of learning" marketing is not proof; do not rely on their outcomes. [S] https://blog.soton.ac.uk/edpsych/?p=1410

### Gaps
- EEF EY/KS1 report full text not read (site blocked, 403); recommendations 4 and 5 titles unconfirmed (one is likely targeted support for struggling children).
- No sourced numbers for session length, items per session, or children's spacing intervals (flagged [J]).
- Rosenshine principles not retrieved directly; Dunlosky 2013 only via secondary mention.
- Not covered: CPA by name in EEF/NCETM text (the concrete/semi-concrete evidence is from IES), UK-specific audio/read-aloud research, number-pad vs choice-tap studies.

## Part 2: Long-term motivation in a kids' maths game (ages 5-11, multi-year)

Evidence tags: [S] = source fetched or seen in search results this session; [K] = my background knowledge, NOT verified this session (check before relying on it); [V] = vendor or advocacy claim.

Search limits: several primary pages (PubMed, SHURA, the ICO games page) were blocked or unreadable. Verbal-reward, unexpected-reward and child-age results from Deci 1999 are [K] only.

### Core science (short)

- **Overjustification.** Deci, Koestner and Ryan 1999 pooled 128 experiments. Engagement-, completion- and performance-contingent rewards all reduced later free-choice interest (d = -0.40, -0.36, -0.28). [S] https://pubmed.ncbi.nlm.nih.gov/10589297/ (via search snippet)
  - Cameron, Banko and Pierce 2001 disputed this. They found rewards are not harmful in general and can help on low-interest tasks. The debate is live. [S] https://link.springer.com/doi/10.1007/BF03392017
  - [K] Deci's moderators: unexpected rewards and verbal praise that gives information on competence do not undermine, and controlling or expected tangible rewards do. Effects were larger for children.
  - Design rule: reward the world and the tools, not the act. Never promise "do X, get Y".
- **Intrinsic integration.** Habgood and Ainsworth 2011 (Zombie Division, Journal of the Learning Sciences 20(2)) compared two versions with the same maths. In the intrinsic version, maths was the combat mechanic. In the extrinsic version, maths was a quiz between levels.
  - Study 1 (58 children, 2 hours): the intrinsic version gave more learning.
  - Study 2 (16 children, free choice): children spent far more time on the intrinsic version, reported as about 7 times longer.
  - [S] Source: search summary of https://shura.shu.ac.uk/3556. I could not open the page, so the "7x" figure is secondhand.
- **Decline of maths motivation.** Intrinsic motivation falls most steeply in maths and science from age 9 to 17. [S] Gottfried et al. 2001 and 2009 (Fullerton study), cited in search results.
  - Falling perceived competence, autonomy and relatedness predicted the drop (German study, grades 5 to 10). [S]
  - Parents who encourage the task itself (task-intrinsic practices) at age 9 slowed the decline. [S]
  - Implication: the 9-11 band is where you start losing them. Design for competence, autonomy and relatedness.
- **Mastery vs performance goals, endogenous games, SDT.** [K] Standard theory. Not re-sourced here.

### Ranked mechanics for a multi-year game

1. **Maths is the verb (intrinsic integration).** The core mechanic is the maths itself: build, trade, navigate or fight with numbers. Why: more learning and about 7x the free-choice time (Habgood). Source: shura.shu.ac.uk/3556 [S]. Risk: it is hard to apply to every skill (fractions, word problems), and a mechanic can go stale. Fix: rotate mechanics per topic.
2. **A world that grows and ages with the child.** Examples: a village becomes a town and then a city. Curriculum years map to eras or seasons, and Year 3 unlocks new districts. Why: it gives a long arc and visible years of progress. This is the Animal Crossing model [K], and Zearn-style maps give a similar sense of progress [K]. Risk: content cost. Mitigation: build modular districts.
3. **Learning currency funds a creative sandbox.** Correct work earns materials and the child chooses what to build or decorate. Why: autonomy and ownership. The reward is a tool, not a payment for effort. Source: SDT [K]; Toca Boca-style open play [K]. Risk: if they only grind for materials it becomes extrinsic, so keep the maths inside the building actions too.
4. **Mastery map of skills.** Show a personal map of what they can now do, with colours for learning, solid and mastered. Why: competence feedback is informational, not controlling (SDT) [K]. Counters only go up (matches studio rule). Risk: low-achievers see big grey areas, so show "next best step" and not gaps.
5. **Unlocks tied to new topics, not to volume.** Learning fractions opens the bakery and learning time opens the harbour. Why: it makes new maths feel like new capability. Risk: the gate can feel like a wall. Allow a "visit with a friend/helper" preview.
6. **Unexpected, non-contingent gifts.** Surprise gifts for returning after a break, or for a hard problem, with no promise in advance. Why: [K] unexpected rewards avoid the overjustification effect. Fits the "no streak fear" rule: welcome back, never "you lost". Risk: if it becomes predictable it turns into an expected reward.
7. **Character relationships.** A few characters whose stories advance as the child progresses, with a favourite who "needs help" (a pet or a shopkeeper). Why: relatedness. Strong for ages 5-8 [K]. Source: Animal Crossing / Pokemon-style attachment [K]. Risk: guilt manipulation ("Pip is sad you left") is a dark pattern, so never use it. Characters should welcome, not plead.
8. **Collection with a completion goal, linked to maths.** Creatures, tools or recipes unlocked by skills. Why: collect and complete drive [K]. Risk: gambling feel. Fixed, known unlocks, never random packs.
9. **Choice of path.** At each step, 2-3 activities to pick from (build, race, puzzle), all teaching the same skill. Why: autonomy, which matters most at 9-11 (the decline study [S]). Risk: choice overload for 5-6.
10. **Seasonal and novel content.** Seasonal events with new puzzle types, never time-limited so that missing one hurts. Keep them replayable later. Source: ICO tip on time-limited offers/FOMO [S, secondary]. Risk: FOMO, so use "returning soon" not "gone forever".
11. **Variable difficulty and surprise content (not variable rewards).** Mix in a boss problem, a mystery, or an odd puzzle. Why: novelty keeps attention [K]. Do not use random reward schedules. Risk: low.
12. **Adaptive difficulty with hidden scaffolding.** Aim for success about 80% of the time, with a way to try harder. Why: protects competence. Risk: if there is too little challenge, 9-11s get bored, so offer an optional "hard mode".
13. **Parent/teacher layer.** A weekly summary of what the child can now do, and a shared family project (cooperative city). Why: parental task-intrinsic practices slowed motivation decline [S] (Gottfried 2009). Risk: parents turn it into pressure, so show competence and not time spent.
14. **Class/family cooperation, no chat.** Cooperative goals only (class builds a monument, family garden), with no free text and no rankings. Why: relatedness. UK schools use class rock-star-style competitions (TTRS [V]), but competitive boards hurt low-achievers. Risk: moderation cost is zero without chat, but a group can pressure a weak member, so make contributions anonymous and pooled.
15. **Personal bests, not ranks.** "Faster than your last time" and "your own record". Why: mastery goals (Dweck, Nicholls) [K]. Risk: speed pressure on maths facts causes anxiety [K]. Make timing optional and hidden for young kids.
16. **Identity and customisation.** Avatar, home, title that changes with years (apprentice to expert). Why: identity matters more at 9-11 [K]. TTRS uses coins for avatar items and the "Rock Hero" status [V]. Risk: cosmetics shop turns into pay-to-win/monetisation, so cosmetics must only be earned.
17. **Humour and story depth that scales.** Layers: younger kids get silly characters, older kids get jokes and lore. Risk: content cost.
18. **Teach-back / helping others.** The child "teaches" a character or younger sibling a method. Why: competence plus relatedness [K]. Risk: needs careful design.
19. **Graduation moments.** A visible "end of year" milestone (a festival, a map redraw). Why: a clean sense of progress across years. Risk: players who finish early need "year N+1" preview content.

### What failed or got criticised in real products

- **Prodigy Math.** A February 2021 FTC complaint from 22 child-advocacy groups (Campaign for a Commercial-Free Childhood, Fairplay) alleged membership pressure, visible membership status between classmates, and faster progress for paying members. [S] https://fairplayforkids.org/pf/prodigy/ , https://www.axios.com/2021/02/19/prodigy-math-game-ftc-complaint
  - Their sample: 19 minutes of play showed 16 membership ads and 4 math problems. [S] This is an advocate observation, not a controlled study.
  - Prodigy disputes this and cites a Johns Hopkins case study ("appears to positively relate to student achievement") and its own Florida/Texas studies. Critics quote the same report for a "lack of remediation and actual teaching". [S] https://www.edweek.org/technology/popular-interactive-math-game-prodigy-is-target-of-complaint-to-federal-trade-commission/2021/02 , https://prodigygame.com/research
  - I did not find an FTC outcome. Lesson: a game wrapped around the maths gets criticised as low maths per minute (that is the chocolate-covered broccoli problem).
- **Times Tables Rock Stars / NumBots.** Coins for avatar items, a "rock" leaderboard, class and school competitions. [V] I found no independent efficacy studies: the 2024 DECP Debate critique says "there have not been any formal research studies". [S] https://blog.soton.ac.uk/edpsych/?p=1410 . So it is popular in UK schools but I have no retention data.
- **Duolingo.** A qualitative study of forum posts and 15 interviews documents gamification misuse (users prioritising the streak and XP over learning). [S] https://arxiv.org/abs/2203.16175 . A Decision Lab essay cites a consumer-research paper that streak extension can matter more than the activity (secondhand, unverified). [S] https://thedecisionlab.com/insights/consumer-insights/streak-creep-the-perils-of-too-much-gamification . I found no longitudinal study showing retention with vs without streaks. League pressure is reported in student case studies only.
- **Khan Academy.** The main platform's usage averages only 10-15 minutes a week across districts in a large US study [S, via search snippet; vendor-linked]. Not Khan Kids.
- **DoodleMaths, Mathletics, Zearn, Reflex, Beast Academy, Komodo, Monster Math, DragonBox 5+, Khan Kids.** I found no retention data in this session. Do not cite them as evidence. [K] only: DragonBox hides the maths in play, Beast Academy uses puzzles and comics, Zearn is lesson-based with a path.

### Children's Code constraints (ICO Age Appropriate Design Code)

Standards cited from search results [S]; exact text not fully verified.
- **Standard 13, nudge techniques.** Do not use nudges to get children to give unnecessary personal data or weaken privacy settings. Nudge toward wellbeing instead (breaks, mid-level pause and save). https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/13-nudge-techniques/
- **Standard 5, detrimental use of data.** Do not use children's data in ways shown to harm wellbeing.
- **Standard 12, profiling.** Profiling (adaptive personalisation) must be OFF by default unless there is a compelling best-interests reason. [S] Note: adaptive difficulty may need a documented best-interests justification. Check with a lawyer.
- **ICO games-designer tips (2023).** Risk-assess randomised rewards such as loot boxes. Avoid FOMO (time-limited and "one-time-only" offers). The tips are best practice, not binding. [S] https://ico.org.uk/for-organisations/childrens-code-hub/top-tips-for-games-designers-how-to-comply-with-the-children-s-code (page returned 403 to me; this is from law-firm summaries)
- **Reward loops, continuous scroll, autoplay, notifications.** The ICO lists these as engagement-driven design that can harm. [S] No streak-specific text found.
- Not verified here: Standard 3 (age-appropriate), Standard 15 (online tools), Standard 11 (parental controls) and the exact wording of the "continuous play" provisions.

### Age bands (mostly [K], with the decline evidence [S])

| | 5-7 | 9-11 |
|---|---|---|
| Draws | Characters, praise, collecting, silly humour, stories | Autonomy, mastery, identity, status, wit |
| Rewards | Immediate, visible, small and frequent | Meaningful unlocks, customisation, personal bests |
| Social | Parent and teacher present | Peers, cooperative teams, safe sharing |
| Turn-offs | Failure with no recovery, long text | "Babyish" art and tone, forced pacing, condescension |
| Design | Few choices, guided path, narration | More choices, hard mode, optional depth, humour |
| Risk | Over-reliance on praise | Maths motivation falls steepest at this age [S] |

### Recommendation (for the owner)

Points alone will get stale. Make the maths the mechanic (1), tie the reward to a growing world (2, 3, 5), and keep progress visible and non-punishing (4, 6). Add choice (9) and parent visibility (13) for the 9-11 band.

## Part 3: England National Curriculum maths Y1-Y6 + reading level guidance (research for children's maths game)

Researched 2026-12-06. Primary sources fetched: gov.uk Mathematics programmes of study (API body, text copied verbatim into the JSON, only the `[Fraction:a/b]` markup flattened to a/b and "[for example...]" notes kept); DfE "Mathematics guidance: key stages 1 and 2" (PDF, Sept 2021 edition; RTP codes and titles taken from its summary table); DfE "Government response to the Curriculum and Assessment Review" (Nov 2025, PDF text read). Phonics/common-exception/maths-vocabulary content in Part B is from the English PoS page plus my own knowledge of the statutory appendices and NCETM glossary (not re-fetched; flagged where so).

Files: JSON of 242 objectives `/private/tmp/claude-501/s/173591241187/scratchpad/curriculum-england-y1-y6.json` (fields id, year, strand, text, rtp). Strand codes: `npv` Number & place value; `as` Add/subtract; `md` Mult/divide; `asmd` Y6 merged section (DfE Y6 section is one heading, "Number - addition, subtraction, multiplication and division"; its bullets are kept as `asmd`); `frac` Fractions (decimals, percentages from Y4/Y5); `meas` Measurement; `geom` Geometry - properties of shapes; `pos` Geometry - position & direction; `stats` Statistics; `ratio` Ratio & proportion (Y6 only); `alg` Algebra (Y6 only). Y1 has no statistics; Y3 has no position/direction strand; Y1 `md` has a single objective.

### 0. Key headline: 2025 Curriculum and Assessment Review (CAR)

- Final report published 5 Nov 2025 (Becky Francis); government response same day.
- **Nothing changes for pupils now.** The 2013/2014 programmes of study remain current. Government will **publish a revised national curriculum by spring 2027, first teaching September 2028** (full, not phased). So Y1 pupils in Sept 2026-27 follow the old content; the Y1 intake of Sept 2028 gets the new one. Build the data model so a second curriculum version ("england-2028") can be added.
- Maths specifically (response, p.34): review curriculum KS1-3 with "a particular focus on resequencing content (particularly in the 'number' domain) to deepen understanding, including via non-routine problem solving". No new maths topics announced yet; expect re-ordering of number content across years.
- Multiplication Tables Check (Y4) stays; timed nature kept as it is core to the purpose, STA to "minimise unintended impacts". STA to consider revisions to end-of-KS1 and KS2 maths tests once curriculum is confirmed; KS2 assessments phased so pupils learn new content first. "Current assessment arrangements continue for an interim period."
- KS1 tests stay optional (STA to improve take-up); no return of statutory KS1 SATs. Reception baseline and phonics check stay; new statutory Year 8 reading test and a Year 8 expectation to assess maths and writing progress (not Y1-6 relevant).
- Implication: IDs of the form y3.npv.* are stable under the 2014 curriculum; version them (`curriculum: "england-2014"`).

### A. Maths programmes of study, England

### A1. Year / age / calendar

| Year | Age at 1 Sept (turns during year) | Phase | National assessment |
|---|---|---|---|
| Reception | 4 (5) | EYFS | Reception Baseline Assessment (statutory since Sept 2021, first 6 weeks); EYFS profile at end |
| Y1 | 5 (6) | KS1 | Phonics screening check, week of mid-June (statutory); retake in Y2 if not met |
| Y2 | 6 (7) | KS1 | KS1 SATs (maths papers 1 arithmetic + 2 reasoning, English reading) **optional since 2023/24**; teacher assessment still reported; end of KS1 |
| Y3 | 7 (8) | Lower KS2 | none |
| Y4 | 8 (9) | Lower KS2 | **Multiplication Tables Check (MTC)**, statutory, 3-week window in June: 25 questions, 6 s each, tables up to 12x12 |
| Y5 | 9 (10) | Upper KS2 | none |
| Y6 | 10 (11) | Upper KS2 | KS2 SATs, second week of **May** (arithmetic; 2 reasoning papers; scaled score 100 = expected standard) |

School year starts early September, ends July. Cut-off 31 Aug (summer-born children are the youngest). Y7-Y9 = KS3, ages 11-14.
One-line cross-curriculum note: Scotland P2 ~ Y1 (P1 ~ Reception; P1 starts age ~4.5-5.5); US Grade = England Year - 1 (Y1 ~ Kindergarten, Y2 ~ Grade 1, Y6 ~ Grade 5); Wales and NI have their own curricula. Keep a `curriculumId` + `yearLabel` + `ageAtSept` in the data model.

### A2. Number ranges and fluency by year

| Year | Whole numbers | Decimals / fractions | Facts and tables (statutory) | Calculation methods |
|---|---|---|---|---|
| Y1 | count to and across 100; read/write 1-20 in words; operations within 20 | 1/2, 1/4 | bonds within 20; count in 2s, 5s, 10s | concrete/pictorial; no formal written method |
| Y2 | numbers to 100 (place value 10s/1s) | 1/3, 1/4, 2/4, 3/4; 1/2 = 2/4 | **2, 5, 10 tables**; facts to 20 fluent, related to 100 | mental + informal written, 2-digit + 2-digit |
| Y3 | to 1,000 | tenths; same-denominator add/sub within 1 | **3, 4, 8 tables**; count in 4, 8, 50, 100 | formal columnar to 3 digits; 2-digit x 1-digit |
| Y4 | to 10,000 (4-digit), negatives; round to 10/100/1,000 | hundredths, decimals to 2 dp, 1/4, 1/2, 3/4 decimals | **all tables to 12x12**; count in 6, 7, 9, 25, 1,000. **MTC in June** | columnar to 4 digits; 2/3-digit x 1-digit |
| Y5 | to 1,000,000; round to 100,000 | thousandths (3 dp), mixed/improper, percentages (1/2,1/4,1/5,2/5,4/5) | factors, multiples, primes to 19, squares/cubes | long multiplication (2-digit), short division |
| Y6 | to 10,000,000 | fraction x/÷, 3 dp, FDP equivalences | order of operations, common factors/multiples | long multiplication, long division, 2 dp division |

Calculators: not before end of KS2. Y6 adds ratio (scale factor, % of amounts), algebra (simple formulae, linear sequences, 2 unknowns), area of triangles/parallelograms, volume, circles, four-quadrant coordinates, pie charts, mean.

### A3. Strands present each year

| Strand | Y1 | Y2 | Y3 | Y4 | Y5 | Y6 |
|---|---|---|---|---|---|---|
| Number & place value | x | x | x | x | x | x |
| Addition & subtraction | x | x | x | x | x | x (merged `asmd`) |
| Multiplication & division | x | x | x | x | x | x (merged `asmd`) |
| Fractions (decimals, %) | x | x | x | x (decimals) | x (decimals, %) | x |
| Measurement | x | x | x | x | x | x |
| Geometry - properties | x | x | x | x | x | x |
| Geometry - position/direction | x (turns) | x | none | x (coordinates) | x | x |
| Statistics | none | x | x | x | x | x |
| Ratio & proportion | | | | | | x |
| Algebra | | | | | | x |

### A4. Ready-to-progress (RTP) criteria, DfE 2021 (79 codes, KS1-2; none for Reception, none for KS3)
Code format = year + strand + number. Strand letters: NPV number and place value, NF number facts, AS addition/subtraction, MD multiplication/division, F fractions, G geometry (Y6 combines AS and MD into `6AS/MD`). Statutory objective IDs carry the RTP codes in the JSON `rtp` array (best-effort mapping, every code mapped at least once; RTP is DfE's priority subset, wording is not one-to-one with statutory bullets - a few codes, e.g. 4F-1/4F-2 mixed numbers, are readiness for Y5 and sit loosely against a Y4 bullet). Titles abridged from the DfE table:

| Code | Criterion (abridged) |
|---|---|
| 1NPV-1 | Count within 100 forwards and backwards from any number |
| 1NPV-2 | Reason about the location of numbers to 20 in the linear number system; compare with < > = |
| 1NF-1 | Develop fluency in addition/subtraction facts within 10 |
| 1NF-2 | Count in multiples of 2, 5, 10 (up to 10 multiples), from any multiple, forwards and backwards; odd numbers |
| 1AS-1 | Compose numbers to 10 from 2 parts; partition numbers to 10; odd and even |
| 1AS-2 | Read, write and interpret equations with + - =; relate to real-life contexts |
| 1G-1 | Recognise common 2D/3D shapes in different orientations; rectangles, triangles, cuboids, pyramids not always similar |
| 1G-2 | Compose 2D and 3D shapes from smaller shapes to match an example; manipulate orientation |
| 2NPV-1 | Place value of each digit in two-digit numbers; compose/decompose, standard and non-standard partitioning |
| 2NPV-2 | Location of any two-digit number in the linear number system; previous/next multiple of 10 |
| 2NF-1 | Secure fluency in add/subtract facts within 10 through continued practice |
| 2AS-1 | Add and subtract across 10 |
| 2AS-2 | Recognise the subtraction structure of "difference"; answer "How many more...?" |
| 2AS-3 | Add/subtract within 100 (1): only ones or only tens to/from a two-digit number |
| 2AS-4 | Add/subtract within 100 (2): any two two-digit numbers |
| 2MD-1 | Recognise repeated addition; multiplication equations, products within 2, 5, 10 tables |
| 2MD-2 | Grouping problems with unknown number of groups; missing factor; quotitive division equations |
| 2G-1 | Precise language for properties of 2D/3D shapes; compare by similarities and differences |
| 3NPV-1 | 10 tens = 1 hundred; 100 is 10 times 10; how many 10s in other three-digit multiples of 10 |
| 3NPV-2 | Place value in three-digit numbers; standard and non-standard partitioning |
| 3NPV-3 | Location of any three-digit number in linear number system; previous/next multiple of 100 and 10; rounding to nearest of each |
| 3NPV-4 | Divide 100 into 2, 4, 5, 10 equal parts; read scales in multiples of 100 |
| 3NF-1 | Secure fluency in add/subtract facts that bridge 10 |
| 3NF-2 | Recall multiplication and division facts for 10, 5, 2, 4, 8 tables; recognise multiples |
| 3NF-3 | Apply place value to known additive/multiplicative facts (scaling by 10) |
| 3AS-1 | Calculate complements to 100 |
| 3AS-2 | Add and subtract up to three-digit numbers using columnar methods |
| 3AS-3 | Manipulate the additive relationship: inverse, part-part-whole, commutativity |
| 3MD-1 | Apply multiplication/division facts to contextual problems; quotitive and partitive division |
| 3F-1 | Interpret and write proper fractions to represent parts of a whole |
| 3F-2 | Find unit fractions of quantities using division facts |
| 3F-3 | Location of any fraction within 1 in the linear number system |
| 3F-4 | Add and subtract fractions with the same denominator within 1 |
| 3G-1 | Recognise right angles as a property of shape or a turn; right angles in different orientations |
| 3G-2 | Draw polygons by joining marked points; identify parallel and perpendicular sides |
| 4NPV-1 | 10 hundreds = 1 thousand; 1,000 is 10 times 100; how many 100s in other four-digit multiples of 100 |
| 4NPV-2 | Place value in four-digit numbers; partitioning |
| 4NPV-3 | Location of any four-digit number in the linear number system; multiples of 1,000, 100, 10; rounding |
| 4NPV-4 | Divide 1,000 into 2, 4, 5, 10 equal parts; read scales in multiples of 1,000 |
| 4NF-1 | Recall multiplication and division facts up to 12x12; recognise products as multiples |
| 4NF-2 | Solve division with two-digit dividends and one-digit divisors including remainders |
| 4NF-3 | Apply place value to known additive/multiplicative facts (scaling by 100) |
| 4MD-1 | Multiply and divide whole numbers by 10 and 100 (whole number quotients) |
| 4MD-2 | Manipulate multiplication and division equations; commutative property |
| 4MD-3 | Understand and apply the distributive property of multiplication |
| 4F-1 | Location of mixed numbers in the linear number system |
| 4F-2 | Convert mixed numbers to improper fractions and vice versa |
| 4F-3 | Add and subtract improper and mixed fractions with the same denominator, bridging wholes |
| 4G-1 | Draw polygons specified by coordinates in the first quadrant; translate |
| 4G-2 | Regular polygons; perimeter of regular and irregular polygons |
| 4G-3 | Line symmetry; reflect shapes in a line of symmetry; complete symmetric figures |
| 5NPV-1 | 10 tenths = 1 one; 100 hundredths = 1 one; 0.1 is 1/10 of 1 |
| 5NPV-2 | Place value in numbers with up to 2 decimal places |
| 5NPV-3 | Location of numbers with up to 2 dp in the linear number system; rounding |
| 5NPV-4 | Divide 1 into 2, 4, 5, 10 equal parts; read scales in units of 1 |
| 5NPV-5 | Convert between units of measure incl. common decimals and fractions |
| 5NF-1 | Secure fluency in multiplication table facts and division facts; multiples |
| 5NF-2 | Apply place value to facts (scaling by 1 tenth or 1 hundredth) |
| 5MD-1 | Multiply and divide numbers by 10 and 100 (making 10x, 100x, 1/10, 1/100 the size) |
| 5MD-2 | Find factors and multiples; common factors/multiples; express a number as a product of 2 or 3 factors |
| 5MD-3 | Multiply up to 4 digits by one digit using a formal written method |
| 5MD-4 | Divide up to 4 digits by one digit using a formal written method; interpret remainders |
| 5F-1 | Find non-unit fractions of quantities |
| 5F-2 | Find equivalent fractions; same value, same position |
| 5F-3 | Recall decimal equivalents for 1/2, 1/4, 1/5, 2/5, 4/5 and multiples |
| 5G-1 | Compare, estimate, measure and draw angles in degrees |
| 5G-2 | Compare areas; calculate area of rectangles in standard units |
| 6NPV-1 | Relationship between powers of 10 from 1 hundredth to 10 million |
| 6NPV-2 | Place value in numbers up to 10 million incl. decimal fractions |
| 6NPV-3 | Location of any number up to 10 million in the linear number system; rounding |
| 6NPV-4 | Divide powers of 10 into 2, 4, 5, 10 equal parts; read scales |
| 6AS/MD-1 | Quantify additive and multiplicative relationships (multiplication by whole number) |
| 6AS/MD-2 | Use a given calculation to derive a related one (properties, inverse, place value) |
| 6AS/MD-3 | Solve problems involving ratio relationships |
| 6AS/MD-4 | Solve problems with 2 unknowns |
| 6F-1 | Recognise when fractions can be simplified; use common factors |
| 6F-2 | Express fractions in a common denomination to compare |
| 6F-3 | Compare fractions with different denominators incl. >1; choose reasoning vs common denominator |
| 6G-1 | Draw, compose and decompose shapes according to given properties (dimensions, angles, area) |

(Y1 has 8 codes, Y2 10, Y3 17, Y4 16, Y5 16, Y6 12 = 79. Verify wording against the DfE PDF before quoting publicly: https://assets.publishing.service.gov.uk/media/6140b7008fa8f503ba3dc8d1/Maths_guidance_KS_1_and_2.pdf)

### A5. Key Stage 3 (Y7-Y9) strand headings only
Working mathematically (fluency, reasoning, problem solving); Number; Algebra; Ratio, proportion and rates of change; Geometry and measures; Probability; Statistics. (Strand code additions: `rpr`, `geom` merges properties+position, `prob`.) Statutory 2014 KS3 is a single three-year block, not split by year. Sets-and-ratios and algebra grow here; Y8 gets the new diagnostic tests from 2028-ish.

### A6. Objectives (short view; full verbatim text in JSON)
Format: id | text (truncated) | RTP. 242 objectives: Y1 27, Y2 38, Y3 35, Y4 42, Y5 51, Y6 49.

(The objective list per year is in objectives.json.)

### B. Reading level per year

### B1. Phonics progression (England)
- DfE requires systematic synthetic phonics (SSP), using a DfE-validated programme (Little Wandle Letters and Sounds Revised, Read Write Inc, Jolly Phonics, Sounds-Write, Floppy's Phonics, Phonics International etc.). Original DfE "Letters and Sounds" (2007) phases are still the common yardstick.
- Letters and Sounds phases: P1 listening (Nursery); P2 first ~19 letters, CVC reading (Reception autumn); P3 remaining letters + digraphs ch sh th ng ai ee igh oa oo ar or ur ow oi ear air ure er (Reception); P4 adjacent consonants, CCVC/CVCC, no new GPCs (end Reception); **P5 (Y1 autumn-spring)** alternative spellings and pronunciations: ay ou ie ea oy ir ue aw wh ph ew oe au a-e e-e i-e o-e u-e; tricky words; **P6 (Y1 summer - Y2)** spelling: past tense -ed, -ing, suffixes -ful -ly -ness -ment, plurals -s/-es, contractions, long words.
- **Year 1 end-of-year target (phonics screening check, mid-June):** 40 words, 20 real + 20 pseudo-words; pass mark has been 32/40 each year. Words are decodable by Phase 2-5 GPCs. A child who passes can decode unfamiliar regular words, not read fluently at pace.
- Y1 statutory reading: apply phonics to decode, read common exception words, read words with contractions (I'm, I'll, we'll), read aloud accurately books that are consistent with their phonic knowledge. Y1 spelling: spell words with taught GPCs and common exception words, 40+ phonemes.
- Y2: finishes phonics (Phase 6), reads fluently with growing speed, sentences of 2 clauses ("and", "but", "because"), spelling patterns like -tion later. Y2 children who did not meet the Y1 check retake it in June of Y2.
- Reading-age proxies (use only for rough calibration): end Y1 ~6-6.5 (book bands Turquoise/Purple/Gold), end Y2 ~7-7.5 (White/Lime), end Y3 ~8, end Y4 ~9, end Y5 ~10, end Y6 ~11. About 20% of Y1 children do not meet the phonics standard (DfE 2025 response says 80% meet it), and about 26% miss the KS2 maths standard - assume a wide spread inside every year.

### B2. Common exception words (National Curriculum English, Appendix 1 - spelling)
Statutory for spelling; "common exception words" = words whose GPCs are unusual/tricky for the phonics the child has met so far. Lists are as published (written from memory of the appendix, ASCII; check against Appendix 1 before shipping audio/word banks):

**Year 1 (45 words):** the, a, do, to, today, of, said, says, are, were, was, is, his, has, I, you, your, they, be, he, me, she, we, no, go, so, by, my, here, there, where, love, come, some, one, once, ask, friend, school, put, push, pull, full, house, our

**Year 2 (about 59 words):** door, floor, poor, because, find, kind, mind, behind, child, children*, wild, climb, most, only, both, old, cold, gold, hold, told, every, everybody, even, great, break, steak, pretty, beautiful, after, fast, last, past, father, class, grass, pass, plant, path, bath, hour, move, prove, improve, sure, sugar, eye, could, should, would, who, whole, any, many, clothes, busy, people, water, again, half, money, Mr, Mrs, parents, Christmas  (*only when -ren is not pronounced as in "children"; the list notes this)

**Years 3 and 4 statutory spelling list (100 words, taught across Y3-4):** accident(ally), actual(ly), address, answer, appear, arrive, believe, bicycle, breath, breathe, build, busy/business, calendar, caught, centre, century, certain, circle, complete, consider, continue, decide, describe, different, difficult, disappear, early, earth, eight/eighth, enough, exercise, experience, experiment, extreme, famous, favourite, February, forward(s), fruit, grammar, group, guard, guide, heard, heart, height, history, imagine, increase, important, interest, island, knowledge, learn, length, library, material, medicine, mention, minute, natural, naughty, notice, occasion(ally), often, opposite, ordinary, particular, peculiar, perhaps, popular, position, possess(ion), possible, potatoes, pressure, probably, promise, purpose, quarter, question, recent, regular, reign, remember, sentence, separate, special, straight, strange, strength, suppose, surprise, therefore, though/although, thought, through, various, weight, woman/women. Maths-relevant ones: circle, century, quarter, length, height, weight, minute, position, group, increase, regular, straight, eight, calendar, February, centre, question, answer, different. Y5-6 list (100 words more, e.g. average, equipment, according, accommodate) is out of range for a first build.

Practical rule: the Y1 and Y2 common exception words are safe in Y1/Y2 text even though not phonically regular; any other word outside the child's phonics phase needs audio or a picture. For the maths game also pre-teach number words one to twenty (Y1 statutory: read and write 1-20 in words): "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty" - several are not decodable early (one, two, eight, twelve...).

### B3. Maths vocabulary per year (compiled from the PoS notes and NCETM-style glossary; not fetched live)
Introduce words one or two at a time, always with picture + audio, always in the year they are first needed. A word listed once stays in scope for all later years.
- **Y1:** one more, one less, more than, less than, fewer, most, least, equal to, count, number, add, plus, altogether, total, take away, subtract, minus, left, equals, number bond, half, quarter, whole, long/short, tall, heavy/light, full/empty, first/next/last, before/after, today/yesterday/tomorrow, morning/afternoon/evening, days of the week, o'clock, half past, coin, note, pence, circle, square, triangle, rectangle, cube, sphere, cone, pyramid, turn, left/right, forwards/backwards.
- **Y2:** tens, ones, digit, greater than, less than, order, odd, even, sum, difference, how many more, tally, pictogram, table, group, array, times, multiply, divide, share, equal groups, double, half, third, quarter, three quarters, inverse, estimate, measure, centimetre, metre, gram, kilogram, litre, temperature, degrees, quarter past/to, minute, hour, pound, change, side, vertex/vertices, edge, face, line of symmetry, right angle, clockwise, anticlockwise, pattern, sequence.
- **Y3:** hundreds, product, multiple, quotient (avoid early), remainder, column, estimate, inverse, tenth, numerator/denominator (use "top/bottom number" with the word), unit fraction, equivalent, perimeter, millimetre, 24-hour, am/pm, noon, midnight, Roman numerals, acute, obtuse, right angle, perpendicular, parallel, horizontal, vertical, bar chart, scale, axis.
- **Y4:** thousand, negative, round, factor, commutative, hundredth, decimal, decimal point, equivalent fraction, area, rectilinear, polygon, quadrilateral, triangle types (equilateral, isosceles, scalene), symmetry, reflect, coordinate, x/y axis, quadrant, translation, time graph, discrete/continuous data, Roman numerals to C.
- **Y5:** prime, composite, square number, cube number, factor pair, improper fraction, mixed number, thousandths, percent, per cent, reflex angle, degrees, protractor, volume, capacity, imperial, line graph, timetable, reflection.
- **Y6:** ratio, proportion, scale factor, formula, variable/unknown, algebra, simplify, common denominator, order of operations (BODMAS/BIDMAS), mean, average, pie chart, radius, diameter, circumference, net, vertically opposite angles, coordinate plane, negative coordinates, cubic units.

### B4. Practical text rules for the game

Assumptions: UK spelling (colour, centre, metre, maths), £/p, 24-hour from Y3, metric. Use numerals; spell number words only where the objective is reading them (Y1 1-20, Y2 to 100).

| Year band | Max words per sentence | Sentence structure | Instruction length | Audio |
|---|---|---|---|---|
| Y1 (age 5-6, phonics P5 emerging) | **5-7** | Single clause, imperative or simple question, present tense. "Tap the bigger group." "How many ducks?" No "if/unless/whereas", no negatives, no passive. Use only Y1 exception words + decodable words + the maths glossary. | one instruction, <= 8 words, + 1 picture; story context <= 2 short sentences | **Yes, every instruction and every word problem narrated by default, tap-to-replay always visible.** |
| Y2 (6-7) | **7-9** | Simple + compound ("and", "but", "because"). "Sam has 14 stars. 6 are red. How many are not red?" Up to 3 short sentences. | <= 2 sentences | **Yes by default** for instructions and word problems; auto-play first time a new word type appears, then on demand; text shown alongside. |
| Y3-Y4 (7-9) | **10-12** | Compound plus simple subordinate ("when", "if", "after"). Up to 4 sentences; one unfamiliar maths word per problem, defined on tap. | <= 3 sentences | Optional (toggle on by default for new users, remembered; replay button). Narrate new vocabulary, always narrate to children who struggle (see settings). |
| Y5-Y6 (9-11) | **14-16** | Multi-clause, multi-step word problems, tables/charts, fractions in words ("three quarters"), formal terms. | <= 4 sentences | Optional; off by default; keep one-tap read-aloud for accessibility (dyslexia, EAL). |

Rules that hold for all years: one idea per sentence; put the question last; numbers as numerals; same word for same idea (do not alternate add/plus/sum in the same screen until the child has met all); avoid idioms and "tricky" contexts (no UK-specific money confusion, no "dozen"); avoid words outside the band's reading level except maths words introduced with audio; use short monosyllabic verbs (find, tap, count, drag, pick); wording in questions should match the PoS vocabulary (e.g. "more than", "fewer"); keep line length <= 40 characters on mobile; font 24 px minimum for Y1-2 (this ties to mobile-essentials rule).

**Does Y1 need audio narration for every instruction? Yes.** Justification: (a) in the autumn term Y1 children have just finished Reception phonics (Phase 4) and read only simple decodable words; by summer (about 80% pass the check) they decode, but slowly and the maths load would then compete with decoding load (cognitive load); (b) the maths content (counting to 100, bonds, shapes) is language-light, so reading must never gate access; (c) 2025 DfE data: ~20% do not meet the standard; summer-born, EAL, and SEND pupils are larger groups in Y1; (d) accessibility convention for early-years apps. Keep text on screen as a reading practice companion with word highlighting, not as the only channel. Also: no timers on reading-dependent tasks; icon-based hints (hand, arrows, ticks); no instructions that exist only in speech without a visual cue in noisy classrooms; offer a mute with captions. For Y2 narrate by default for the same reasons (reading becomes fluent only about mid-Y2). From Y3 narration becomes a support, not a necessity.

Suggested level-of-reading gating in the data model: `readingBand` in {"phonics1" (Y1), "phonics2" (Y2), "ks2lower" (Y3-4), "ks2upper" (Y5-6)} with max words, allowed vocabulary list, narrationDefault; let a profile override (parent setting "read to me"). Allow a "play at reading year X" setting independent of maths year, because maths year and reading ability may differ.

### C. Caveats
- RTP-to-objective mapping is mine (best fit); the JSON `rtp` array is not DfE-official.
- Part B word lists and maths vocabulary were written from knowledge of the statutory appendix and NCETM glossary, not scraped; verify against https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study/national-curriculum-in-england-english-programmes-of-study (Appendix 1 spelling) before shipping.
- Pass mark for the phonics check, MTC format and test dates are the 2025 values and can change; SATs timetable is announced yearly by STA.
- The Y3 3NPV-1 and 4NPV-1 headings in the DfE PDF both say "10 hundreds and 1 thousand" in the page headings but the summary table text for Y3 is "10 tens = 1 hundred"; the table text is used above.
- 2028 curriculum: IDs are for england-2014; expect resequencing of number content.

