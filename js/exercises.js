/* Exercise library.
   One line per exercise:
   Name | primary muscle | secondary muscles | equipment | movement | tracking | cues | mistakes
   Tracking: wr weight+reps · br bodyweight reps (+ optional added weight) · as assisted reps
             t time (+ optional weight) · dt distance+time                                        */
'use strict';
const MUSCLES = { chest:'Chest', lats:'Lats', upback:'Upper back', traps:'Traps', lowback:'Lower back', fdelt:'Front delts', sdelt:'Side delts', rdelt:'Rear delts', biceps:'Biceps', triceps:'Triceps', forearms:'Forearms', quads:'Quads', hams:'Hamstrings', glutes:'Glutes', adductors:'Adductors', calves:'Calves', abs:'Abs', obliques:'Obliques', cardio:'Cardio' };
const EQUIP = { bb:'Barbell', db:'Dumbbell', mc:'Machine', cb:'Cable', bw:'Bodyweight', kb:'Kettlebell', sm:'Smith machine', ez:'EZ bar', tb:'Trap bar', bd:'Band', pl:'Plate', cd:'Cardio machine', ot:'Other' };
const MOVES = { squat:'Squat', hinge:'Hinge', lunge:'Lunge', hpush:'Horizontal push', vpush:'Vertical push', hpull:'Horizontal pull', vpull:'Vertical pull', iso:'Isolation', core:'Core', carry:'Carry', power:'Power', cond:'Conditioning' };

const LIBRARY_SRC = `
Barbell Bench Press|chest|triceps,fdelt|bb|hpush|wr|Pull shoulder blades back and down;Lower to the lower chest;Drive feet into the floor as you press|Bouncing the bar off the chest;Elbows flared to 90 degrees
Incline Barbell Bench Press|chest|fdelt,triceps|bb|hpush|wr|Set the bench at 15-30 degrees;Touch just below the collarbone;Keep wrists stacked over elbows|Bench too steep, turning it into a shoulder press;Losing upper-back tightness
Decline Barbell Bench Press|chest|triceps|bb|hpush|wr|Lock your legs in first;Touch the bottom of the chest;Press straight up|Lowering toward the neck;Unracking without a spotter
Close-Grip Bench Press|triceps|chest,fdelt|bb|hpush|wr|Hands about shoulder width;Tuck elbows toward the ribs;Finish with a hard lockout|Gripping so narrow the wrists bend;Letting elbows flare
Paused Bench Press|chest|triceps,fdelt|bb|hpush|wr|Hold the bar still on the chest for 1-2 seconds;Stay tight through the pause;Press explosively|Relaxing onto the chest;Counting the pause too fast
Floor Press|triceps|chest,fdelt|bb|hpush|wr|Lower until upper arms touch the floor;Pause briefly;Press without rocking|Slamming the elbows down;Arching to shorten the lift
Dumbbell Bench Press|chest|triceps,fdelt|db|hpush|wr|Lower until you feel a chest stretch;Keep forearms vertical;Press up and slightly in|Clanking the dumbbells at the top;Cutting the bottom short
Incline Dumbbell Press|chest|fdelt,triceps|db|hpush|wr|Bench at 15-30 degrees;Elbows about 45 degrees from the body;Control the lowering|Arching until it becomes a flat press;Dropping the dumbbells fast
Decline Dumbbell Press|chest|triceps|db|hpush|wr|Hook your feet securely;Lower beside the lower chest;Press over the shoulders|Letting the dumbbells drift toward the face;Rushing the setup
Dumbbell Fly|chest|fdelt|db|iso|wr|Keep a soft bend in the elbows;Open until you feel a stretch;Hug the weight back up|Turning it into a press;Going too heavy at the stretch
Incline Dumbbell Fly|chest|fdelt|db|iso|wr|Low incline;Move only at the shoulder;Squeeze the upper chest at the top|Straight, locked elbows;Dropping below a comfortable stretch
Machine Chest Press|chest|triceps,fdelt|mc|hpush|wr|Set handles level with mid chest;Keep your back on the pad;Stop just short of the stack touching|Seat too low, loading the shoulders;Shrugging as you press
Incline Machine Press|chest|fdelt,triceps|mc|hpush|wr|Handles start at upper chest;Drive elbows forward and up;Lower for 2-3 seconds|Lifting hips off the seat;Half reps
Smith Machine Bench Press|chest|triceps,fdelt|sm|hpush|wr|Line the bar up with the lower chest;Set the safety stops;Keep shoulder blades pinned|Bench placed too high under the bar;Bouncing at the bottom
Smith Machine Incline Press|chest|fdelt,triceps|sm|hpush|wr|Bar lands on the upper chest;Low incline;Smooth, even tempo|Elbows flared wide;Skipping the safety stops
Pec Deck|chest|fdelt|mc|iso|wr|Handles at chest height;Lead with the elbows;Pause where the pads meet|Shoulders rolling forward;Letting the stack slam
Cable Crossover|chest|fdelt|cb|iso|wr|Step forward for constant tension;Sweep hands down and together;Slow return to a stretch|Leaning so far it becomes a press;Bending elbows more each rep
Low-to-High Cable Fly|chest|fdelt|cb|iso|wr|Pulleys at the bottom;Scoop up to chin height;Squeeze the upper chest|Shrugging at the top;Using body swing
Seated Cable Fly|chest|fdelt|cb|iso|wr|Back flat on the pad;Arms open in line with chest;Bring hands together slowly|Setting the pulleys above the shoulders;Rushing the stretch
Push-Up|chest|triceps,fdelt,abs|bw|hpush|br|Body in one straight line;Chest to the floor;Hands under the shoulders|Sagging hips;Leading with the chin
Deficit Push-Up|chest|triceps,fdelt|bw|hpush|br|Hands on handles or plates;Sink below hand level;Keep the core braced|Losing the plank position;Short range
Diamond Push-Up|triceps|chest,fdelt|bw|hpush|br|Hands together under the chest;Elbows track back;Full lockout|Hands too far forward;Elbows flaring out
Chest Dip|chest|triceps,fdelt|bw|vpush|br|Lean the torso forward;Lower until upper arms are parallel;Push up without locking hard|Dropping too deep for your shoulders;Swinging the legs
Assisted Dip|chest|triceps,fdelt|mc|vpush|as|Less assistance is harder;Lean slightly forward;Lower under control|Bouncing on the pad;Shrugging at the bottom
Landmine Press|fdelt|chest,triceps|bb|vpush|wr|Bar end at shoulder height;Lean in slightly;Press up and forward|Arching the lower back;Pressing only halfway
Svend Press|chest|fdelt|pl|iso|wr|Squeeze plates together hard;Press straight out;Return slowly|Letting the squeeze go;Shrugging
Barbell Overhead Press|fdelt|sdelt,triceps,upback|bb|vpush|wr|Squeeze the glutes;Move your head back, then through;Finish with the bar over mid foot|Leaning back into an incline press;Pressing the bar around the face
Push Press|fdelt|triceps,quads,sdelt|bb|power|wr|Short, straight dip;Drive hard through the legs;Lock out overhead|Dipping forward onto the toes;Pressing before the leg drive ends
Seated Barbell Press|fdelt|sdelt,triceps|bb|vpush|wr|Back supported;Lower to the chin or below;Press in a straight line|Sliding down the bench;Cutting depth
Seated Dumbbell Shoulder Press|fdelt|sdelt,triceps|db|vpush|wr|Forearms vertical at the bottom;Lower to ear level;Press up and slightly in|Big arch in the lower back;Partial reps
Standing Dumbbell Press|fdelt|sdelt,triceps,abs|db|vpush|wr|Brace the abs and glutes;Press overhead without leaning;Lower with control|Using leg drive by accident;Ribs flaring up
Arnold Press|fdelt|sdelt,triceps|db|vpush|wr|Start palms facing you;Rotate as you press;Reverse the turn on the way down|Rotating only at the top;Rushing
Machine Shoulder Press|fdelt|sdelt,triceps|mc|vpush|wr|Handles start at shoulder level;Back flat;Press smoothly to near lockout|Seat too low;Shrugging into the ears
Smith Machine Shoulder Press|fdelt|sdelt,triceps|sm|vpush|wr|Bar travels just in front of the face;Upright bench;Lower to chin level|Pressing behind the neck without the mobility;Bench too far forward
Pike Push-Up|fdelt|triceps,sdelt|bw|vpush|br|Hips high;Lower the head in front of the hands;Press back up and away|Turning it into a regular push-up;Elbows wide
Handstand Push-Up|fdelt|triceps,sdelt,traps|bw|vpush|br|Brace hard against the wall;Lower the head under control;Press to full lockout|Dropping onto the head;Over-arching
Dumbbell Lateral Raise|sdelt|traps|db|iso|wr|Lead with the elbows;Stop at shoulder height;Lower for 2-3 seconds|Swinging the weight;Shrugging it up
Cable Lateral Raise|sdelt|traps|cb|iso|wr|Pulley at the bottom, cable behind or in front;Raise out, not forward;Keep tension at the bottom|Leaning away too far;Bending the elbow to cheat
Machine Lateral Raise|sdelt||mc|iso|wr|Pads just above the elbows;Push out through the elbows;Pause at the top|Shrugging;Dropping the weight
Leaning Lateral Raise|sdelt||db|iso|wr|Hold a post and lean away;Raise to shoulder height;Control the way down|Twisting the torso;Going too heavy
Front Raise|fdelt|sdelt|db|iso|wr|Raise to eye level;Slight elbow bend;No body swing|Leaning back;Lifting too high
Plate Front Raise|fdelt|sdelt|pl|iso|wr|Hold at 3 and 9 o'clock;Raise to eye level;Lower slowly|Rocking the hips;Bending the arms
Upright Row|sdelt|traps,biceps|ez|vpull|wr|Hands at least shoulder width;Pull elbows up and out;Stop at lower-chest height|Narrow grip pinching the shoulders;Pulling to the chin
Rear Delt Fly|rdelt|upback|db|iso|wr|Hinge until nearly parallel;Sweep arms out wide;Thumbs slightly down|Pulling shoulder blades together first;Bouncing
Reverse Pec Deck|rdelt|upback|mc|iso|wr|Chest on the pad;Arms at shoulder height;Push out and back|Turning it into a row;Going too heavy
Cable Rear Delt Fly|rdelt|upback|cb|iso|wr|Cross the cables at head height;Pull out and slightly down;Pause at full reach|Bending the elbows more each rep;Leaning back
Face Pull|rdelt|upback,traps|cb|hpull|wr|Pull the rope toward your eyes;Finish with hands beside the ears;Hold for a second|Pulling to the chest;Leaning back with momentum
Band Pull-Apart|rdelt|upback|bd|iso|br|Arms straight at chest height;Pull until the band touches you;Return slowly|Shrugging;Snapping back
Conventional Deadlift|hams|glutes,lowback,traps,forearms|bb|hinge|wr|Bar over mid foot;Pull the slack out first;Push the floor away|Hips shooting up first;Rounding the lower back
Sumo Deadlift|glutes|quads,adductors,hams,lowback|bb|hinge|wr|Shins vertical at the start;Push knees out over toes;Keep your chest up|Stance too wide to break the floor;Knees caving in
Trap Bar Deadlift|quads|glutes,hams,traps,lowback|tb|hinge|wr|Stand in the center;Hips lower than a deadlift, higher than a squat;Drive through the whole foot|Standing too far forward;Jerking the bar
Romanian Deadlift|hams|glutes,lowback|bb|hinge|wr|Push the hips back;Bar stays on the thighs;Stop when the hips stop moving|Squatting it down;Letting the bar drift forward
Dumbbell Romanian Deadlift|hams|glutes,lowback|db|hinge|wr|Soft knees;Slide dumbbells down the legs;Snap hips through|Rounding to reach lower;Bending the knees too much
Stiff-Leg Deadlift|hams|glutes,lowback|bb|hinge|wr|Knees nearly straight;Hinge from the floor;Keep a flat back|Locking the knees hard;Bouncing off the floor
Deficit Deadlift|hams|glutes,lowback,quads|bb|hinge|wr|Stand on a 1-3 inch platform;Keep the bar over mid foot;Stay patient off the floor|Too tall a platform;Losing back position
Rack Pull|lowback|traps,glutes,hams|bb|hinge|wr|Set pins at or just below the knee;Take the slack out;Finish with glutes|Leaning back at the top;Bouncing off the pins
Single-Leg Romanian Deadlift|hams|glutes|db|hinge|wr|Keep hips square;Reach the back leg long;Move slowly for balance|Opening the hip;Rounding forward
Good Morning|hams|lowback,glutes|bb|hinge|wr|Bar on the upper back;Hips back, soft knees;Stop before the back rounds|Going too heavy early;Turning it into a squat
Back Extension|lowback|glutes,hams|bw|hinge|br|Pad just below the hip crease;Hinge, do not curl;Stop at a straight line|Over-arching at the top;Swinging
Reverse Hyperextension|glutes|hams,lowback|mc|hinge|wr|Hold the pad tight;Lift until legs are level;Lower slowly|Swinging the legs;Arching the back
Cable Pull-Through|glutes|hams|cb|hinge|wr|Face away from a low pulley;Push hips back;Stand tall and squeeze|Pulling with the arms;Squatting
Kettlebell Swing|glutes|hams,lowback|kb|power|wr|Hike the bell back;Snap the hips;Let the arms float|Squatting the swing;Lifting with the shoulders
Pull-Up|lats|biceps,upback|bw|vpull|br|Start from a dead hang;Drive elbows to your pockets;Chin over the bar|Kipping when strength is the goal;Half reps
Chin-Up|lats|biceps,upback|bw|vpull|br|Palms facing you, shoulder width;Pull your chest to the bar;Lower all the way|Shrugging at the top;Cutting the bottom
Neutral-Grip Pull-Up|lats|biceps,upback|bw|vpull|br|Palms facing each other;Lead with the chest;Full stretch at the bottom|Swinging;Craning the neck
Assisted Pull-Up|lats|biceps,upback|mc|vpull|as|Less assistance is harder;Pause at the top;Lower for 2-3 seconds|Bouncing off the pad;Using far too much help
Lat Pulldown|lats|biceps,upback|cb|vpull|wr|Slight lean back;Pull to the upper chest;Control the way up|Pulling behind the neck;Rocking backward
Close-Grip Pulldown|lats|biceps,upback|cb|vpull|wr|Neutral handle;Drive elbows down;Stretch at the top|Leaning far back;Curling it with the arms
Reverse-Grip Pulldown|lats|biceps|cb|vpull|wr|Palms facing you;Elbows tight to the body;Chest up|Wrists curling;Short range
Single-Arm Lat Pulldown|lats|biceps|cb|vpull|wr|Reach fully at the top;Pull elbow to the hip;Keep the torso still|Twisting to finish;Shrugging
Straight-Arm Pulldown|lats|triceps,abs|cb|iso|wr|Arms almost straight;Sweep the bar to your thighs;Feel the stretch overhead|Turning it into a pushdown;Standing too close
Machine Pulldown|lats|biceps,upback|mc|vpull|wr|Thighs locked under the pads;Pull elbows down;Smooth return|Lifting off the seat;Yanking the first inch
Barbell Row|upback|lats,biceps,lowback|bb|hpull|wr|Hinge to about 45 degrees or lower;Pull to the lower ribs;Keep the torso still|Standing up as you row;Jerking with the hips
Pendlay Row|upback|lats,biceps,lowback|bb|hpull|wr|Torso parallel to the floor;Every rep starts from the floor;Pull explosively|Raising the chest to meet the bar;Rounding the back
Underhand Barbell Row|lats|upback,biceps|bb|hpull|wr|Palms up, shoulder width;Pull to the belly button;Elbows close|Too upright;Curling the bar
T-Bar Row|upback|lats,biceps|bb|hpull|wr|Straddle the bar and hinge;Drive elbows back;Squeeze for a beat|Rounding the lower back;Short range with big plates
Chest-Supported Row|upback|lats,rdelt,biceps|db|hpull|wr|Chest glued to the bench;Let the shoulders stretch forward;Pull elbows back|Lifting the chest off the pad;Shrugging
One-Arm Dumbbell Row|lats|upback,biceps|db|hpull|wr|Brace a hand on the bench;Pull elbow to the hip;Full stretch at the bottom|Rotating the torso open;Yanking the weight
Meadows Row|lats|upback,rdelt|bb|hpull|wr|Stand beside a landmine;Overhand grip on the bar end;Elbow out and up|Twisting hard;Standing too tall
Seated Cable Row|upback|lats,biceps|cb|hpull|wr|Sit tall;Pull to the stomach;Reach forward between reps|Rocking back and forth;Shoulders rolled forward at the finish
Wide-Grip Cable Row|upback|rdelt,lats|cb|hpull|wr|Elbows out wide;Pull to the lower chest;Pause and squeeze|Shrugging;Leaning back
Machine Row|upback|lats,biceps|mc|hpull|wr|Chest on the pad;Lead with the elbows;Slow return|Pushing off with the legs;Half reps
High Row Machine|lats|upback,biceps|mc|hpull|wr|Pull down and back;Chest up;Stretch overhead|Leaning far back;Using only the arms
Inverted Row|upback|lats,biceps|bw|hpull|br|Body straight under the bar;Pull your chest to it;Lower fully|Hips sagging;Leading with the chin
Barbell Shrug|traps|forearms,upback|bb|iso|wr|Shrug straight up;Hold at the top;Lower slowly|Rolling the shoulders;Bouncing with the knees
Dumbbell Shrug|traps|forearms|db|iso|wr|Arms long at your sides;Lift shoulders to ears;Pause|Bending the elbows;Short range
Trap Bar Shrug|traps|forearms|tb|iso|wr|Stand tall;Shrug up, not forward;Control the drop|Using leg drive;Neck jutting forward
Barbell Curl|biceps|forearms|bb|iso|wr|Elbows pinned to your sides;Curl to shoulder height;Lower fully|Swinging the hips;Elbows drifting forward
EZ-Bar Curl|biceps|forearms|ez|iso|wr|Hands on the angled grips;Squeeze at the top;Slow lowering|Leaning back;Skipping the bottom stretch
Dumbbell Curl|biceps|forearms|db|iso|wr|Turn palms up as you lift;Keep upper arms still;Full extension|Swinging;Rushing the lowering
Hammer Curl|biceps|forearms|db|iso|wr|Palms face each other;Curl straight up;Keep wrists firm|Rocking the torso;Elbows sliding forward
Incline Dumbbell Curl|biceps|forearms|db|iso|wr|Lie back at 45-60 degrees;Arms hang behind you;Curl without moving the elbows|Sitting up to finish;Going too heavy
Preacher Curl|biceps|forearms|ez|iso|wr|Armpits at the top of the pad;Lower almost straight;Squeeze up|Dropping into the bottom;Lifting elbows
Machine Preacher Curl|biceps|forearms|mc|iso|wr|Line elbows up with the pivot;Smooth arc;Hold the top|Shoulders shrugging;Cutting the stretch
Concentration Curl|biceps||db|iso|wr|Elbow braced on the inner thigh;Curl to the shoulder;Lower slowly|Using the shoulder;Leaning back
Spider Curl|biceps||ez|iso|wr|Chest on an incline bench;Arms hang straight down;Hard squeeze at the top|Swinging the elbows;Resting at the top
Cable Curl|biceps|forearms|cb|iso|wr|Low pulley, elbows still;Constant tension;Slow return|Standing too far back;Leaning
Bayesian Cable Curl|biceps||cb|iso|wr|Face away from the pulley;Arm starts behind the body;Curl without swinging forward|Elbow drifting forward;Too heavy to stretch
Reverse Curl|forearms|biceps|ez|iso|wr|Palms down;Wrists straight;Controlled tempo|Wrists bending down;Swinging
Triceps Pushdown|triceps||cb|iso|wr|Elbows pinned to your sides;Push to full lockout;Return to 90 degrees|Leaning over the bar;Elbows moving
Rope Pushdown|triceps||cb|iso|wr|Spread the rope at the bottom;Keep shoulders down;Pause at lockout|Using body weight;Half reps
Overhead Cable Extension|triceps||cb|iso|wr|Face away from the pulley;Elbows by the ears;Stretch deep, then extend|Elbows flaring;Arching the back
Overhead Dumbbell Extension|triceps||db|iso|wr|Hold one dumbbell with both hands;Lower behind the head;Extend fully|Ribs flaring;Moving the upper arms
Skull Crusher|triceps||ez|iso|wr|Lower to the forehead or just behind;Keep elbows pointing up;Extend smoothly|Elbows flaring wide;Turning it into a press
JM Press|triceps|chest|bb|iso|wr|Lower toward the upper chest;Fold at the elbows;Press back up|Going too heavy early;Letting it become a bench press
Triceps Dip|triceps|chest,fdelt|bw|vpush|br|Stay upright;Elbows go straight back;Lock out at the top|Leaning forward;Sinking too deep
Bench Dip|triceps|fdelt|bw|vpush|br|Hips close to the bench;Lower to 90 degrees;Press through the palms|Shoulders rolling forward;Going too deep
Triceps Kickback|triceps||db|iso|wr|Upper arm level with the torso;Extend fully;Hold a second|Swinging the arm;Dropping the elbow
Machine Triceps Extension|triceps||mc|iso|wr|Line elbows up with the pivot;Full lockout;Slow return|Lifting the elbows;Slamming the stack
Wrist Curl|forearms||db|iso|wr|Forearms on a bench;Let the weight roll to the fingers;Curl up|Lifting forearms;Rushing
Reverse Wrist Curl|forearms||db|iso|wr|Palms down on the bench;Lift the knuckles;Light weight, slow reps|Too heavy;Tiny range
Barbell Back Squat|quads|glutes,adductors,lowback|bb|squat|wr|Brace before you descend;Knees follow the toes;Drive up through mid foot|Knees caving in;Hips rising faster than the chest
Low-Bar Squat|quads|glutes,hams,lowback,adductors|bb|squat|wr|Bar across the rear delts;Sit back and down;Keep the bar over mid foot|Bar sliding down the back;Folding forward
Paused Squat|quads|glutes,adductors|bb|squat|wr|Hold the bottom for 2 seconds;Stay braced;Drive straight up|Relaxing at the bottom;Bouncing out of the pause
Front Squat|quads|glutes,upback,abs|bb|squat|wr|Elbows high;Bar rests on the shoulders;Stay upright|Elbows dropping;Gripping too hard
Box Squat|quads|glutes,hams|bb|squat|wr|Sit back onto the box;Stay tight, do not relax;Drive up|Plopping down;Rocking to stand
Zercher Squat|quads|glutes,upback,abs|bb|squat|wr|Bar in the elbow crease;Stay tall;Knees out|Rounding the upper back;Letting the bar drift
Goblet Squat|quads|glutes,abs|db|squat|wr|Hold the weight at your chest;Elbows inside the knees;Sit between the hips|Heels lifting;Rounding forward
Smith Machine Squat|quads|glutes|sm|squat|wr|Feet slightly forward;Control the depth;Push through mid foot|Feet too far out;Hips tucking under
Hack Squat|quads|glutes|mc|squat|wr|Back flat on the pad;Deep, controlled reps;Drive through the whole foot|Heels lifting;Locking knees hard
Pendulum Squat|quads|glutes|mc|squat|wr|Feet low for more quad;Sink deep;Smooth turnaround|Bouncing at the bottom;Short range
Belt Squat|quads|glutes,adductors|mc|squat|wr|Belt low on the hips;Stay upright;Full depth|Leaning on the handles;Heels lifting
Leg Press|quads|glutes,adductors|mc|squat|wr|Feet shoulder width;Lower until just before the hips roll;Press without locking hard|Lower back peeling off the pad;Tiny range with big weight
Leg Extension|quads||mc|iso|wr|Knee lined up with the pivot;Lift to full extension;Hold for a second|Swinging the weight;Hips lifting
Walking Lunge|quads|glutes,hams|db|lunge|wr|Long, steady steps;Back knee toward the floor;Push through the front foot|Short steps;Torso wobbling
Reverse Lunge|glutes|quads,hams|db|lunge|wr|Step straight back;Keep weight on the front leg;Stand tall|Pushing off the back foot;Narrow stance
Barbell Lunge|quads|glutes,hams|bb|lunge|wr|Bar steady on the upper back;Hip-width steps;Drop straight down|Feet on a tightrope;Leaning forward
Bulgarian Split Squat|quads|glutes,adductors|db|lunge|wr|Back foot on a bench;Drop straight down;Drive through the front foot|Front foot too close;Pushing with the back leg
Split Squat|quads|glutes|db|lunge|wr|Both feet stay planted;Lower the back knee;Stay tall|Front heel lifting;Rushing
Step-Up|glutes|quads|db|lunge|wr|Whole foot on the box;Stand without pushing off;Lower slowly|Bouncing from the bottom foot;Box too high
Pistol Squat|quads|glutes,abs|bw|squat|br|Reach the free leg forward;Sit down slowly;Keep the heel planted|Collapsing at the bottom;Knee caving
Sissy Squat|quads||bw|iso|br|Rise onto the toes;Knees travel forward;Keep hips open|Bending at the hips;Going too deep too soon
Bodyweight Squat|quads|glutes|bw|squat|br|Arms forward for balance;Hips below knees;Even tempo|Heels lifting;Knees caving
Lying Leg Curl|hams|calves|mc|iso|wr|Hips pressed into the pad;Curl all the way;Slow lowering|Hips lifting;Jerking the start
Seated Leg Curl|hams|calves|mc|iso|wr|Lean slightly forward;Pad above the heel;Full stretch each rep|Sliding forward;Letting the stack drop
Nordic Curl|hams|glutes|bw|iso|br|Anchor the ankles;Lower as slowly as you can;Keep hips straight|Bending at the hips;Dropping fast
Glute-Ham Raise|hams|glutes,lowback|bw|iso|br|Knees just behind the pad;Body straight;Curl yourself up|Breaking at the hips;Swinging
Stability Ball Leg Curl|hams|glutes,abs|ot|iso|br|Hips up the whole time;Pull heels in;Roll out slowly|Hips dropping;Rushing
Barbell Hip Thrust|glutes|hams|bb|hinge|wr|Upper back on the bench;Chin tucked;Full lockout with shins vertical|Over-arching the lower back;Feet too far out
Machine Hip Thrust|glutes|hams|mc|hinge|wr|Belt snug on the hips;Drive through the heels;Hold the top|Ribs flaring;Half lockouts
Glute Bridge|glutes|hams|bw|hinge|br|Heels close to hips;Squeeze at the top;Keep ribs down|Pushing with the lower back;Rushing
Single-Leg Hip Thrust|glutes|hams|bw|hinge|br|Shoulders on a bench;Keep hips level;Pause at the top|Hips tilting;Short range
Cable Kickback|glutes|hams|cb|iso|wr|Ankle cuff on a low pulley;Kick back, not up;Squeeze|Arching the back;Swinging
Hip Abduction Machine|glutes||mc|iso|wr|Sit tall or lean forward;Push knees out;Slow return|Bouncing;Letting the stack touch
Hip Adduction Machine|adductors||mc|iso|wr|Start in a comfortable stretch;Squeeze together;Control the opening|Opening too wide;Jerking
Copenhagen Plank|adductors|obliques|bw|core|t|Top leg on a bench;Hips high;Straight line|Hips sagging;Holding your breath
Standing Calf Raise|calves||mc|iso|wr|Deep stretch at the bottom;Pause for a second;Rise onto the big toe|Bouncing;Bending the knees
Seated Calf Raise|calves||mc|iso|wr|Pad on the lower thighs;Full stretch;Hold the top|Tiny range;Too much weight
Leg Press Calf Raise|calves||mc|iso|wr|Balls of the feet on the edge;Knees nearly straight;Slow stretch|Locking knees hard;Feet slipping
Single-Leg Calf Raise|calves||bw|iso|br|Stand on a step;Drop the heel fully;Rise high|Bouncing;Pulling with the arms
Tibialis Raise|calves||bw|iso|br|Lean on a wall;Pull toes to the shins;Lower slowly|Bending the knees;Rushing
Plank|abs|obliques|bw|core|t|Elbows under shoulders;Squeeze the glutes;Ribs down|Hips sagging;Looking up
Side Plank|obliques|abs,glutes|bw|core|t|Elbow under the shoulder;Lift the hips high;Stay in one line|Rolling forward;Hips dropping
Hanging Leg Raise|abs|forearms|bw|core|br|Curl the pelvis up;No swinging;Lower slowly|Only lifting the thighs;Using momentum
Hanging Knee Raise|abs|forearms|bw|core|br|Knees toward the chest;Round the lower back;Pause|Swinging;Dropping the legs
Captain's Chair Leg Raise|abs||ot|core|br|Back against the pad;Curl the hips up;Control down|Arching the back;Kicking
Cable Crunch|abs||cb|core|wr|Hips stay still;Curl ribs to pelvis;Slow return|Sitting back onto the heels;Pulling with the arms
Machine Crunch|abs||mc|core|wr|Curl through the spine;Exhale hard;Slow return|Pulling with the arms;Too heavy
Ab Wheel Rollout|abs|lats|ot|core|br|Tuck the pelvis first;Roll only as far as you stay flat;Pull back with the abs|Lower back sagging;Going too far too soon
Decline Sit-Up|abs||bw|core|br|Curl up one segment at a time;Hands at the chest;Lower slowly|Yanking the neck;Dropping back
Bicycle Crunch|abs|obliques|bw|core|br|Rotate shoulder to knee;Slow and controlled;Lower back down|Pulling the neck;Racing
Dead Bug|abs||bw|core|br|Lower back pressed down;Opposite arm and leg;Exhale as you reach|Back arching;Moving too fast
Russian Twist|obliques|abs|pl|core|wr|Lean back with a tall chest;Rotate the ribs;Control each side|Only moving the arms;Rounding
Pallof Press|obliques|abs|cb|core|wr|Stand side-on to the cable;Press straight out;Resist the twist|Hips turning;Standing too close
Cable Woodchop|obliques|abs|cb|core|wr|Turn through the torso;Arms stay long;Pivot the back foot|Pulling with the arms;Rushing
Dumbbell Side Bend|obliques||db|core|wr|One dumbbell only;Bend straight sideways;Stretch each rep|Holding two dumbbells;Leaning forward
V-Up|abs||bw|core|br|Reach hands to toes;Long body at the bottom;Exhale on the way up|Using momentum;Bending the knees early
Hollow Hold|abs||bw|core|t|Lower back glued down;Arms and legs long;Breathe shallow|Back arching;Legs too low
Farmer's Carry|forearms|traps,abs|db|carry|t|Stand tall;Short quick steps;Crush the handles|Leaning to one side;Shrugging
Suitcase Carry|obliques|forearms,traps|kb|carry|t|One side loaded;Stay perfectly level;Walk slowly|Leaning away;Twisting
Dead Hang|forearms|lats|bw|carry|t|Full grip on the bar;Relax the shoulders;Breathe|Swinging;Holding your breath
Overhead Carry|fdelt|abs,traps|kb|carry|t|Arm locked by the ear;Ribs down;Steady steps|Bent elbow;Arching back
Power Clean|traps|hams,glutes,quads,upback|bb|power|wr|Push the floor away;Jump and shrug;Catch with fast elbows|Pulling early with the arms;Catching on the wrists
Hang Clean|traps|hams,glutes,quads|bb|power|wr|Start above the knee;Extend violently;Pull yourself under|Swinging the bar out;Slow elbows
Clean and Jerk|quads|fdelt,glutes,traps|bb|power|wr|Reset after the clean;Straight dip and drive;Lock out overhead|Pressing out the jerk;Dipping forward
Power Snatch|traps|hams,glutes,fdelt|bb|power|wr|Wide grip;Keep the bar close;Punch up to lockout|Bar looping away;Early arm bend
Dumbbell Snatch|glutes|fdelt,traps,hams|db|power|wr|Flat back at the start;Explode through the hips;Punch overhead|Pressing it out;Rounding
Dumbbell Thruster|quads|fdelt,glutes,triceps|db|power|wr|Full squat;Drive straight into the press;Breathe at the top|Pausing between squat and press;Shallow squats
Barbell Thruster|quads|fdelt,glutes,triceps|bb|power|wr|Front rack with high elbows;Use leg drive;Finish overhead|Elbows dropping;Pressing too early
Turkish Get-Up|abs|fdelt,glutes|kb|power|wr|Eyes on the bell;One position at a time;Arm stays vertical|Rushing;Bent elbow
Box Jump|quads|glutes,calves|ot|power|br|Swing the arms;Land softly on the whole foot;Step down|Box too high;Jumping down
Medicine Ball Slam|abs|lats|ot|power|br|Reach tall;Slam with the whole body;Squat to pick up|Rounding the back;Only using arms
Wall Ball|quads|fdelt,glutes|ot|power|wr|Squat below parallel;Throw as you stand;Catch and flow down|Standing too close;Shallow squats
Burpee|cardio|chest,quads|bw|cond|br|Chest to the floor;Jump the feet in;Small hop at the top|Sagging the back;Starting too fast
Mountain Climber|cardio|abs|bw|cond|t|Hands under the shoulders;Drive knees fast;Hips level|Hips bouncing;Hands creeping forward
Jumping Jack|cardio|calves|bw|cond|t|Stay light on the feet;Full arm swing;Steady rhythm|Landing hard;Half range
Battle Ropes|cardio|fdelt,abs|ot|cond|t|Quarter squat;Fast, even waves;Keep breathing|Standing upright;Only using arms
Jump Rope|cardio|calves|ot|cond|t|Turn from the wrists;Small jumps;Elbows close|Jumping too high;Big arm circles
Sled Push|cardio|quads,glutes,calves|ot|cond|dt|Arms firm;Low body angle;Drive with short steps|Hips too high;Stopping mid push
Treadmill Run|cardio|quads,hams,calves|cd|cond|dt|Land under your hips;Relaxed shoulders;Quick, short steps|Holding the rails;Overstriding
Incline Treadmill Walk|cardio|glutes,calves|cd|cond|dt|Stand tall;Let go of the rails;Steady breathing|Hanging on the handles;Leaning back
Outdoor Run|cardio|quads,hams,calves|ot|cond|dt|Start easier than you think;Relax the hands;Keep an even pace|Going out too fast;Overstriding
Rowing Machine|cardio|upback,quads,hams|cd|cond|dt|Legs, then hips, then arms;Reverse it going back;Smooth pull|Pulling early with the arms;Rounding
Stationary Bike|cardio|quads|cd|cond|dt|Slight knee bend at the bottom;Smooth circles;Relaxed grip|Seat too low;Bouncing
Assault Bike|cardio|quads,fdelt|cd|cond|dt|Push and pull with the arms;Drive the legs;Pace the first half|Sprinting too early;Only using legs
Elliptical|cardio|quads,glutes|cd|cond|dt|Stand tall;Push and pull the handles;Whole foot down|Leaning on the console;Coasting
Stair Climber|cardio|glutes,quads,calves|cd|cond|dt|Whole foot on the step;Light hands;Steady pace|Draping over the rails;Tiny steps
Ski Erg|cardio|lats,abs,triceps|cd|cond|dt|Reach tall;Crunch and pull down;Bend the knees slightly|Only using arms;Rushing the return
`;
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const LIBRARY = LIBRARY_SRC.trim().split('\n').map(line => {
  const [name,primary,sec,equip,move,track,cues,mistakes] = line.split('|');
  return { id:slug(name), name, primary, secondary:sec?sec.split(','):[], equip, move, track, cues:cues.split(';'), mistakes:mistakes.split(';') };
});

/* Starter routines: [name, [[exercise, sets, reps, restSeconds?]]] */
const STARTERS = [
  ['Full Body A',[['barbell-back-squat',3,5],['barbell-bench-press',3,5],['barbell-row',3,8],['dumbbell-lateral-raise',2,12],['plank',2,45]]],
  ['Full Body B',[['romanian-deadlift',3,8],['barbell-overhead-press',3,5],['lat-pulldown',3,10],['leg-press',2,12],['cable-crunch',2,12]]],
  ['Push',[['barbell-bench-press',4,6],['seated-dumbbell-shoulder-press',3,8],['incline-dumbbell-press',3,10],['cable-lateral-raise',3,12],['rope-pushdown',3,12]]],
  ['Pull',[['lat-pulldown',4,8],['seated-cable-row',3,10],['chest-supported-row',3,10],['face-pull',3,15],['ez-bar-curl',3,10]]],
  ['Legs',[['barbell-back-squat',4,6],['romanian-deadlift',3,8],['leg-press',3,10],['seated-leg-curl',3,12],['standing-calf-raise',4,12]]],
  ['Upper',[['barbell-bench-press',3,6],['barbell-row',3,8],['seated-dumbbell-shoulder-press',3,10],['lat-pulldown',3,10],['dumbbell-curl',2,12],['triceps-pushdown',2,12]]],
  ['Lower',[['conventional-deadlift',3,5],['hack-squat',3,10],['bulgarian-split-squat',2,10],['lying-leg-curl',3,12],['standing-calf-raise',3,12]]]
].map(([name,ex]) => ({ name, ex:ex.map(([exId,sets,reps,rest]) => ({ exId, sets, reps, rest:rest||null })) }));
if (typeof module !== 'undefined') module.exports = { LIBRARY, MUSCLES, EQUIP, MOVES, STARTERS };
