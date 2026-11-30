// c15: clasificacion determinista de musculos del catalogo.
// Reglas ordenadas: gana la primera que coincide. Solo se emiten terminos del
// vocabulario real del catalogo. Lo que no encaja (o tiene conflicto) -> baja.

export type Confidence = 'alta' | 'media' | 'baja';

export interface ExerciseInput {
  slug: string;
  name_en: string;
  category: string;
  instructions_en?: string[];
}

export interface Classification {
  proposed: { primary: string[]; secondary: string[] };
  confidence: Confidence;
  reason: string;
  ruleId: string | null;
}

export const MUSCLE_VOCABULARY = [
  'abdominals',
  'ankle stabilizers',
  'ankles',
  'back',
  'biceps',
  'calves',
  'chest',
  'core',
  'deltoids',
  'feet',
  'forearms',
  'glutes',
  'groin',
  'hamstrings',
  'hands',
  'hip flexors',
  'inner thighs',
  'lats',
  'lower abs',
  'lower back',
  'obliques',
  'quadriceps',
  'rear deltoids',
  'rhomboids',
  'shoulders',
  'sternocleidomastoid',
  'trapezius',
  'triceps',
  'wrists',
] as const;

const VOCAB_SET = new Set<string>(MUSCLE_VOCABULARY);

export function isVocabularyTerm(term: string): boolean {
  return VOCAB_SET.has(term);
}

type Family = 'push' | 'pull' | 'legs' | 'core' | 'mobility' | 'cardio' | 'skill';

interface Rule {
  id: string;
  family: Family;
  category?: string[];
  match: RegExp;
  primary: string[];
  secondary: string[];
  confidence: Exclude<Confidence, 'baja'>;
  reason: string;
  anyCategory?: boolean;
  compound?: boolean;
}

const rules: Rule[] = [
  // --- PUSH ---
  { id: 'push-up-on-forearms', family: 'core', anyCategory: true, compound: true, match: /(push up on lower arms|modified push up to lower arms)/, primary: ['core'], secondary: ['abdominals', 'shoulders'], confidence: 'alta', reason: 'variante de plancha sobre antebrazos' },
  { id: 'pike-to-cobra-push-up', family: 'core', anyCategory: true, compound: true, match: /pike to cobra push up/, primary: ['chest', 'shoulders'], secondary: ['triceps', 'core'], confidence: 'media', reason: 'transicion pike a cobra: empuje + core' },
  { id: 'superman-push-up', family: 'push', category: ['push'], compound: true, match: /superman push up/, primary: ['chest'], secondary: ['triceps', 'shoulders', 'lower back'], confidence: 'media', reason: 'push-up con extension de espalda' },
  { id: 'handstand-push-up', family: 'push', category: ['push', 'skill'], compound: true, match: /handstand push up/, primary: ['shoulders', 'triceps'], secondary: ['chest'], confidence: 'alta', reason: 'empuje vertical invertido: hombros y triceps' },
  { id: 'scapula-push-up', family: 'push', category: ['push'], match: /scapula push up/, primary: ['shoulders', 'rhomboids'], secondary: ['chest'], confidence: 'alta', reason: 'movilidad escapular: trapecio inferior y romboides' },
  { id: 'side-push-up', family: 'push', category: ['push'], match: /side push up/, primary: ['shoulders', 'triceps'], secondary: ['chest'], confidence: 'alta', reason: 'empuje lateral sobre un brazo' },
  { id: 'close-grip-push-up', family: 'push', category: ['push'], match: /(close grip|diamond) push up/, primary: ['triceps', 'chest'], secondary: ['shoulders'], confidence: 'alta', reason: 'agarre cerrado desplaza el trabajo al triceps' },
  { id: 'reverse-push-up-elbow-lift', family: 'push', category: ['push'], match: /elbow lift reverse push up/, primary: ['triceps', 'chest'], secondary: ['shoulders'], confidence: 'media', reason: 'empuje invertido: triceps protagonista' },
  { id: 'planche', family: 'push', category: ['push', 'skill'], match: /planche/, primary: ['shoulders', 'chest'], secondary: ['triceps', 'core'], confidence: 'alta', reason: 'planche: hombros y pecho en isometria' },
  { id: 'push-up', family: 'push', category: ['push'], match: /push up/, primary: ['chest'], secondary: ['triceps', 'shoulders'], confidence: 'alta', reason: 'patron de empuje horizontal: pectoral principal' },
  { id: 'scapula-dips', family: 'pull', category: ['pull'], compound: true, match: /scapula dips?/, primary: ['rhomboids', 'shoulders'], secondary: ['trapezius'], confidence: 'alta', reason: 'depresion escapular en barra' },
  { id: 'dip', family: 'push', category: ['push'], match: /dip/, primary: ['chest', 'triceps'], secondary: ['shoulders'], confidence: 'alta', reason: 'fondo: pecho inferior y triceps' },
  { id: 'triceps-extension', family: 'push', category: ['push'], match: /triceps extension/, primary: ['triceps'], secondary: ['chest', 'shoulders'], confidence: 'alta', reason: 'extension de codo' },
  { id: 'chest-squeeze', family: 'push', category: ['push'], match: /chest squeeze/, primary: ['chest', 'shoulders'], secondary: ['triceps'], confidence: 'alta', reason: 'isometria de pectoral' },
  { id: 'body-up', family: 'push', category: ['push'], match: /body up/, primary: ['chest', 'triceps'], secondary: ['shoulders'], confidence: 'media', reason: 'fondos en banco (instrucciones)' },

  // --- CORE ---
  { id: 'groin-crunch', family: 'core', category: ['core'], match: /groin crunch/, primary: ['abdominals'], secondary: ['hip flexors', 'inner thighs'], confidence: 'alta', reason: 'crunch con aduccion' },
  { id: 'cross-body-crunch', family: 'core', category: ['core'], match: /cross body/, primary: ['obliques'], secondary: ['core', 'abdominals'], confidence: 'alta', reason: 'flexion cruzada: oblicuos' },
  { id: 'side-crunch', family: 'core', category: ['core'], match: /side crunch/, primary: ['obliques'], secondary: ['core', 'abdominals'], confidence: 'alta', reason: 'flexion lateral: oblicuos' },
  { id: 'twist-hip-lift', family: 'core', category: ['core'], match: /twist hip lift/, primary: ['obliques', 'glutes'], secondary: ['core'], confidence: 'alta', reason: 'rotacion de cadera con oblicuos' },
  { id: 'twisting-leg-raise', family: 'core', category: ['core'], match: /(twisted leg raise|hanging straight twisting)/, primary: ['obliques', 'abdominals'], secondary: ['hip flexors'], confidence: 'alta', reason: 'elevacion de piernas con rotacion' },
  { id: 'side-plank-hip-adduction', family: 'core', category: ['core'], compound: true, match: /side plank hip adduction/, primary: ['obliques'], secondary: ['glutes'], confidence: 'alta', reason: 'plancha lateral + aduccion' },
  { id: 'reverse-plank-leg-lift', family: 'core', category: ['core'], match: /reverse plank with leg lift/, primary: ['glutes', 'lower back'], secondary: ['hamstrings', 'core'], confidence: 'alta', reason: 'plancha invertida: gluteos y lumbar' },
  { id: 'front-plank-twist', family: 'core', category: ['core'], match: /front plank with twist/, primary: ['obliques'], secondary: ['core', 'abdominals'], confidence: 'alta', reason: 'plancha frontal con rotacion' },
  { id: 'kneeling-plank-shoulder-tap', family: 'core', category: ['core'], match: /kneeling plank tap shoulder/, primary: ['core', 'shoulders'], secondary: ['abdominals'], confidence: 'alta', reason: 'plancha con toque de hombro' },
  { id: 'power-point-plank', family: 'core', category: ['core'], match: /power point plank/, primary: ['core', 'shoulders'], secondary: ['abdominals'], confidence: 'alta', reason: 'plancha con protraccion escapular' },
  { id: 'side-plank', family: 'core', category: ['core'], match: /(side plank|side bridge)/, primary: ['obliques', 'core'], secondary: ['abdominals'], confidence: 'alta', reason: 'plancha lateral: oblicuos' },
  { id: 'plank', family: 'core', category: ['core'], match: /plank/, primary: ['core'], secondary: ['abdominals', 'shoulders'], confidence: 'alta', reason: 'plancha frontal: core' },
  { id: 'side-bend', family: 'core', category: ['core'], match: /(side bend|side to side|heel toucher|elbow to knee|oblique|russian twist|crab twist|bent knee lying twist|isometric wipers)/, primary: ['obliques'], secondary: ['core', 'abdominals'], confidence: 'alta', reason: 'flexion/rotacion lateral: oblicuos' },
  { id: 'twist', family: 'core', category: ['core'], match: /twist/, primary: ['obliques'], secondary: ['core', 'abdominals'], confidence: 'alta', reason: 'rotacion de tronco: oblicuos' },
  { id: 'side-hip-parallel-bars', family: 'core', category: ['core'], match: /side hip/, primary: ['obliques', 'core'], secondary: ['abdominals'], confidence: 'alta', reason: 'elevacion lateral de cadera en barras' },
  { id: 'hanging-pike', family: 'core', category: ['core'], match: /hanging pike/, primary: ['abdominals', 'hip flexors'], secondary: ['core'], confidence: 'alta', reason: 'pike colgado: flexion de cadera y abdomen' },
  { id: 'leg-raise', family: 'core', category: ['core'], match: /(leg raise|leg hip raise|leg pull in|knee raise)/, primary: ['abdominals', 'hip flexors'], secondary: ['core', 'lower abs'], confidence: 'alta', reason: 'elevacion de piernas: abdomen y flexores de cadera' },
  { id: 'sit-up-crunch', family: 'core', category: ['core'], match: /(sit up|situp|crunch|cocoon|jackknife)/, primary: ['abdominals', 'hip flexors'], secondary: ['core', 'obliques'], confidence: 'alta', reason: 'flexion de tronco: abdomen' },
  { id: 'dead-bug', family: 'core', category: ['core'], match: /dead bug/, primary: ['core', 'abdominals'], secondary: ['hip flexors'], confidence: 'alta', reason: 'anti-extension con control' },
  { id: 'bear-crawl', family: 'core', category: ['core', 'cardio'], match: /(bear crawl|mountain climber)/, primary: ['core', 'shoulders'], secondary: ['hip flexors', 'abdominals'], confidence: 'alta', reason: 'apoyo en cuadrupedia: core y hombros' },
  { id: 'shoulder-tap', family: 'core', category: ['core'], match: /shoulder tap/, primary: ['core', 'shoulders'], secondary: ['abdominals'], confidence: 'alta', reason: 'plancha con toque de hombro' },
  { id: 'l-sit', family: 'core', category: ['core'], match: /l sit/, primary: ['core', 'abdominals'], secondary: ['hip flexors', 'shoulders'], confidence: 'alta', reason: 'isometria en L: core y flexores de cadera' },
  { id: 'v-sit', family: 'core', category: ['core'], match: /v sit/, primary: ['abdominals', 'hip flexors'], secondary: ['core'], confidence: 'alta', reason: 'compresion abdominal sentado' },
  { id: 'pelvic-tilt-bridge', family: 'core', category: ['core'], match: /pelvic tilt into bridge/, primary: ['glutes', 'core'], secondary: ['hamstrings'], confidence: 'alta', reason: 'puente de gluteos con control pelvico' },
  { id: 'pelvic-tilt', family: 'core', category: ['core'], match: /pelvic tilt/, primary: ['lower back', 'core'], secondary: ['abdominals'], confidence: 'media', reason: 'control lumbopelvico' },
  { id: 'lower-back-curl', family: 'core', category: ['core'], match: /lower back curl/, primary: ['lower back'], secondary: ['core'], confidence: 'alta', reason: 'flexion lumbar controlada' },
  { id: 'sphinx', family: 'core', category: ['core'], match: /sphinx/, primary: ['lower back', 'core'], secondary: ['abdominals'], confidence: 'alta', reason: 'postura sphinx: lumbar y core' },
  { id: 'swimmer-kicks', family: 'core', category: ['core', 'legs'], match: /swimmer kicks/, primary: ['lower back', 'glutes'], secondary: ['core'], confidence: 'media', reason: 'patada alterna en extension: lumbar y gluteos' },
  { id: 'flutter-kicks', family: 'core', category: ['core', 'legs'], match: /flutter kicks/, primary: ['hip flexors', 'core'], secondary: ['abdominals'], confidence: 'alta', reason: 'patada alterna supina: flexores de cadera' },
  { id: 'butt-ups', family: 'core', category: ['core'], match: /butt ups/, primary: ['glutes', 'core'], secondary: ['lower back'], confidence: 'media', reason: 'elevacion de cadera desde supino' },
  { id: 'bottoms-up', family: 'core', category: ['core'], match: /bottoms up/, primary: ['abdominals', 'hip flexors'], secondary: ['core'], confidence: 'alta', reason: 'rodillas al pecho desde supino' },
  { id: 'arm-slingers', family: 'core', category: ['core'], match: /arm slingers/, primary: ['core', 'shoulders'], secondary: ['abdominals'], confidence: 'media', reason: 'colgado con elevacion de rodillas' },
  { id: 'abdominal-fallout', family: 'core', category: ['core'], match: /abdominal fallout/, primary: ['core', 'abdominals'], secondary: ['shoulders'], confidence: 'alta', reason: 'anti-extension en TRX' },
  { id: 'air-bike', family: 'core', category: ['core'], match: /air bike/, primary: ['abdominals', 'hip flexors'], secondary: ['obliques'], confidence: 'alta', reason: 'bicicleta: abdomen y rotacion' },

  // --- PULL ---
  { id: 'muscle-up', family: 'pull', category: ['pull', 'skill'], compound: true, match: /muscle up/, primary: ['lats', 'chest'], secondary: ['biceps', 'triceps', 'shoulders'], confidence: 'media', reason: 'transicion traccion+empuje: variado' },
  { id: 'front-lever', family: 'pull', category: ['pull', 'core'], match: /front lever/, primary: ['lats', 'core'], secondary: ['abdominals', 'shoulders'], confidence: 'media', reason: 'palanca frontal: dorsal y core' },
  { id: 'gironda-chin', family: 'pull', category: ['pull'], match: /sternum chin/, primary: ['lats', 'chest'], secondary: ['biceps'], confidence: 'media', reason: 'dominada al esternon: dorsal y pecho' },
  { id: 'rear-pull-up', family: 'pull', category: ['pull'], match: /rear pull up/, primary: ['lats'], secondary: ['rear deltoids', 'rhomboids', 'biceps'], confidence: 'alta', reason: 'dominada trasera: dorsal y deltoide posterior' },
  { id: 'l-pull-up', family: 'pull', category: ['pull'], match: /l pull up/, primary: ['lats', 'core'], secondary: ['biceps', 'abdominals'], confidence: 'media', reason: 'dominada en L: dorsal y core' },
  { id: 'biceps-pull-up', family: 'pull', category: ['pull'], compound: true, match: /biceps .*pull ups?/, primary: ['lats', 'biceps'], secondary: ['forearms', 'rhomboids'], confidence: 'alta', reason: 'dominada con agarre supino' },
  { id: 'squatting-row', family: 'pull', category: ['pull'], compound: true, match: /squatting row/, primary: ['lats'], secondary: ['biceps', 'quadriceps', 'forearms'], confidence: 'alta', reason: 'remo en sentadilla: dorsal con piernas' },
  { id: 'row', family: 'pull', category: ['pull'], match: /row/, primary: ['lats'], secondary: ['biceps', 'rhomboids', 'forearms'], confidence: 'alta', reason: 'traccion horizontal: dorsal' },
  { id: 'pull-up', family: 'pull', category: ['pull', 'skill'], match: /(pull up|chin up|chin|pulldown)/, primary: ['lats'], secondary: ['biceps', 'rhomboids', 'forearms'], confidence: 'alta', reason: 'traccion vertical: dorsal' },
  { id: 'biceps-curl', family: 'pull', category: ['pull'], match: /(curl|biceps)/, primary: ['biceps'], secondary: ['forearms'], confidence: 'alta', reason: 'flexion de codo: biceps' },

  // --- LEGS ---
  { id: 'glute-bridge', family: 'legs', category: ['legs'], match: /glute bridge/, primary: ['glutes', 'hamstrings'], secondary: ['core', 'lower back'], confidence: 'alta', reason: 'extension de cadera: gluteos' },
  { id: 'bridge', family: 'legs', category: ['legs'], match: /bridge/, primary: ['glutes', 'hamstrings'], secondary: ['core', 'lower back'], confidence: 'alta', reason: 'extension de cadera: gluteos' },
  { id: 'hip-raise', family: 'legs', category: ['legs'], match: /hip raise/, primary: ['glutes', 'hamstrings'], secondary: ['core'], confidence: 'alta', reason: 'extension de cadera' },
  { id: 'hip-extension', family: 'legs', category: ['legs'], match: /hip extension/, primary: ['glutes'], secondary: ['hamstrings'], confidence: 'alta', reason: 'extension de cadera' },
  { id: 'reverse-hyper', family: 'legs', category: ['legs'], match: /reverse hyper/, primary: ['glutes'], secondary: ['lower back', 'hamstrings'], confidence: 'alta', reason: 'extension de cadera en banco' },
  { id: 'hyperextension', family: 'legs', category: ['legs'], match: /hyperextension/, primary: ['lower back'], secondary: ['glutes', 'hamstrings'], confidence: 'alta', reason: 'extension lumbar' },
  { id: 'glute-ham-raise', family: 'legs', category: ['legs'], match: /glute ham raise/, primary: ['glutes', 'hamstrings'], secondary: ['calves', 'lower back'], confidence: 'alta', reason: 'flexion de rodilla con cadera extendida' },
  { id: 'leg-curl', family: 'legs', category: ['legs'], match: /leg curl/, primary: ['hamstrings'], secondary: ['glutes', 'calves'], confidence: 'alta', reason: 'flexion de rodilla: isquios' },
  { id: 'abduction', family: 'legs', category: ['legs'], match: /(abduct|outer hip)/, primary: ['glutes'], secondary: ['hamstrings'], confidence: 'alta', reason: 'abduccion de cadera: gluteo medio' },
  { id: 'adduction', family: 'legs', category: ['legs'], match: /adduction/, primary: ['inner thighs'], secondary: ['glutes'], confidence: 'alta', reason: 'aduccion de cadera: aductores' },
  { id: 'calf', family: 'legs', category: ['legs', 'cardio'], match: /(calf|calves)/, primary: ['calves'], secondary: ['ankles'], confidence: 'alta', reason: 'flexion plantar: gemelos' },
  { id: 'sissy-squat', family: 'legs', category: ['legs'], match: /sissy squat/, primary: ['quadriceps'], secondary: ['calves', 'glutes'], confidence: 'alta', reason: 'sentadilla con rodillas adelante: cuadriceps' },
  { id: 'squat-overhead', family: 'legs', category: ['legs'], match: /squat .*overhead/, primary: ['quadriceps', 'glutes'], secondary: ['shoulders', 'core'], confidence: 'alta', reason: 'sentadilla con alcance overhead' },
  { id: 'lunge-twist', family: 'legs', category: ['legs'], match: /lunge with twist/, primary: ['quadriceps', 'glutes'], secondary: ['obliques', 'core'], confidence: 'alta', reason: 'zancada con rotacion' },
  { id: 'high-knee-lunge', family: 'legs', category: ['legs'], match: /high knees lunge/, primary: ['quadriceps', 'glutes'], secondary: ['hip flexors', 'calves'], confidence: 'alta', reason: 'zancada con rodilla alta' },
  { id: 'jump', family: 'legs', category: ['legs', 'cardio'], match: /(jump|hop)/, primary: ['quadriceps', 'glutes'], secondary: ['calves', 'hamstrings'], confidence: 'alta', reason: 'salto: extension de rodilla y cadera' },
  { id: 'monster-walk', family: 'legs', category: ['legs'], match: /monster walk/, primary: ['glutes'], secondary: ['quadriceps', 'hamstrings'], confidence: 'alta', reason: 'caminata lateral con banda: gluteo medio' },
  { id: 'posterior-step', family: 'legs', category: ['legs'], match: /posterior step/, primary: ['glutes', 'quadriceps'], secondary: ['shoulders', 'core'], confidence: 'media', reason: 'paso posterior con alcance overhead' },
  { id: 'platform-slide', family: 'legs', category: ['legs'], match: /platform slide/, primary: ['glutes', 'quadriceps'], secondary: ['hamstrings'], confidence: 'media', reason: 'deslizamiento unipodal: gluteo y cuadriceps' },
  { id: 'ski-step', family: 'legs', category: ['legs'], match: /ski step/, primary: ['quadriceps', 'glutes'], secondary: ['calves'], confidence: 'media', reason: 'paso tipo esqui: piernas' },
  { id: 'step', family: 'legs', category: ['legs'], match: /step/, primary: ['quadriceps', 'glutes'], secondary: ['calves', 'hamstrings'], confidence: 'media', reason: 'patron de paso: piernas' },
  { id: 'high-knee', family: 'legs', category: ['legs'], match: /high knee/, primary: ['hip flexors', 'quadriceps'], secondary: ['core', 'glutes'], confidence: 'alta', reason: 'elevacion de rodilla: flexores de cadera' },
  { id: 'wall-sit', family: 'legs', category: ['legs'], match: /(march sit|wall sit)/, primary: ['quadriceps', 'glutes'], secondary: ['core'], confidence: 'alta', reason: 'isometria de sentadilla en pared' },
  { id: 'seated-leg-raise', family: 'legs', category: ['legs'], match: /seated leg raise/, primary: ['hip flexors', 'quadriceps'], secondary: ['core'], confidence: 'alta', reason: 'extension de rodilla sentado: cuadriceps' },
  { id: 'kick-out-sit', family: 'legs', category: ['legs'], match: /kick out sit/, primary: ['quadriceps'], secondary: ['hip flexors'], confidence: 'media', reason: 'extension de rodilla sentado (instrucciones)' },
  { id: 'hug-knees', family: 'legs', category: ['legs'], match: /hug keens|hug knees/, primary: ['quadriceps', 'glutes'], secondary: ['hamstrings'], confidence: 'media', reason: 'instrucciones describen sentadilla' },
  { id: 'quads-name', family: 'legs', category: ['legs'], match: /quads/, primary: ['quadriceps', 'glutes'], secondary: ['hamstrings'], confidence: 'media', reason: 'instrucciones describen sentadilla' },
  { id: 'squat-lunge', family: 'legs', category: ['legs'], match: /(squat|lunge|pistol)/, primary: ['quadriceps', 'glutes'], secondary: ['hamstrings', 'calves'], confidence: 'alta', reason: 'dominante de rodilla: cuadriceps y gluteos' },

  // --- MOBILITY (categoria mobility) ---
  { id: 'mob-spine-twist', family: 'mobility', category: ['mobility'], match: /spine twist/, primary: ['obliques'], secondary: ['core', 'lower back'], confidence: 'alta', reason: 'rotacion de columna' },
  { id: 'mob-neck', family: 'mobility', category: ['mobility'], match: /neck/, primary: ['sternocleidomastoid'], secondary: ['trapezius', 'shoulders'], confidence: 'alta', reason: 'estiramiento de cuello' },
  { id: 'mob-wrist', family: 'mobility', category: ['mobility'], match: /wrist/, primary: ['wrists'], secondary: ['hands', 'forearms'], confidence: 'alta', reason: 'movilidad de muneca' },
  { id: 'mob-ankle', family: 'mobility', category: ['mobility'], match: /ankle/, primary: ['ankles'], secondary: ['ankle stabilizers', 'calves'], confidence: 'alta', reason: 'movilidad de tobillo' },
  { id: 'mob-calf', family: 'mobility', category: ['mobility'], match: /calf|calves/, primary: ['calves'], secondary: ['ankles', 'hamstrings'], confidence: 'alta', reason: 'estiramiento de gemelos' },
  { id: 'mob-rear-deltoid', family: 'mobility', category: ['mobility'], match: /rear deltoid/, primary: ['rear deltoids'], secondary: ['trapezius', 'rhomboids'], confidence: 'alta', reason: 'estiramiento de deltoide posterior' },
  { id: 'mob-triceps', family: 'mobility', category: ['mobility'], match: /triceps/, primary: ['triceps'], secondary: ['shoulders', 'chest'], confidence: 'alta', reason: 'estiramiento de triceps' },
  { id: 'mob-lat', family: 'mobility', category: ['mobility'], match: /lat/, primary: ['lats'], secondary: ['rhomboids', 'shoulders'], confidence: 'alta', reason: 'estiramiento de dorsal' },
  { id: 'mob-chest', family: 'mobility', category: ['mobility'], match: /(pec|chest)/, primary: ['chest'], secondary: ['deltoids', 'shoulders'], confidence: 'alta', reason: 'estiramiento de pectoral' },
  { id: 'mob-upper-back', family: 'mobility', category: ['mobility'], match: /upper back/, primary: ['rhomboids'], secondary: ['trapezius', 'lats'], confidence: 'alta', reason: 'estiramiento de espalda alta' },
  { id: 'mob-lower-back', family: 'mobility', category: ['mobility'], match: /lower back/, primary: ['lower back'], secondary: ['glutes', 'core'], confidence: 'alta', reason: 'estiramiento lumbar' },
  { id: 'mob-glute', family: 'mobility', category: ['mobility'], match: /(glute|piriformis)/, primary: ['glutes'], secondary: ['hamstrings', 'lower back'], confidence: 'alta', reason: 'estiramiento de gluteo' },
  { id: 'mob-hamstring', family: 'mobility', category: ['mobility'], match: /(hamstring|toe touch|all fours|rocking frog|iron cross)/, primary: ['hamstrings'], secondary: ['glutes', 'lower back'], confidence: 'alta', reason: 'estiramiento de isquios' },
  { id: 'mob-adductors', family: 'mobility', category: ['mobility'], match: /(butterfly|wide angle)/, primary: ['inner thighs', 'hamstrings'], secondary: ['glutes'], confidence: 'alta', reason: 'apertura de cadera: aductores' },
  { id: 'mob-quads', family: 'mobility', category: ['mobility'], match: /quads/, primary: ['quadriceps'], secondary: ['hip flexors'], confidence: 'alta', reason: 'estiramiento de cuadriceps' },
  { id: 'mob-knee', family: 'mobility', category: ['mobility'], match: /knee/, primary: ['quadriceps', 'hamstrings'], secondary: ['glutes'], confidence: 'media', reason: 'movilidad de rodilla' },
  { id: 'mob-spine-stretch', family: 'mobility', category: ['mobility'], match: /spine stretch/, primary: ['lower back', 'core'], secondary: ['abdominals'], confidence: 'alta', reason: 'estiramiento de columna' },
  { id: 'mob-lateral', family: 'mobility', category: ['mobility'], match: /(standing lateral|side lying floor)/, primary: ['obliques'], secondary: ['lats', 'core'], confidence: 'alta', reason: 'estiramiento lateral de tronco' },
  { id: 'mob-shoulders', family: 'mobility', category: ['mobility'], match: /(elevator|swing|standing archer)/, primary: ['shoulders'], secondary: ['deltoids', 'trapezius'], confidence: 'media', reason: 'circulos/alcances de hombro' },
  { id: 'mob-wall-chest', family: 'mobility', category: ['mobility'], match: /one arm against wall/, primary: ['chest', 'shoulders'], secondary: ['deltoids'], confidence: 'media', reason: 'apertura de pecho contra pared' },
  { id: 'mob-inchworm', family: 'mobility', category: ['mobility'], match: /inchworm/, primary: ['hamstrings', 'shoulders'], secondary: ['core'], confidence: 'media', reason: 'flexion profunda + apoyo de manos' },
  { id: 'mob-upward-dog', family: 'mobility', category: ['mobility'], match: /upward facing dog/, primary: ['lower back', 'chest'], secondary: ['abdominals'], confidence: 'media', reason: 'extension de columna' },
  { id: 'mob-world-greatest', family: 'mobility', category: ['mobility'], match: /world greatest/, primary: ['glutes', 'hamstrings'], secondary: ['core', 'shoulders'], confidence: 'media', reason: 'secuencia global de cadera' },
  { id: 'mob-runners', family: 'mobility', category: ['mobility'], match: /runners/, primary: ['calves'], secondary: ['hamstrings'], confidence: 'alta', reason: 'estiramiento tipo corredor' },
  { id: 'mob-chair-leg', family: 'mobility', category: ['mobility'], match: /chair leg extended/, primary: ['quadriceps'], secondary: ['hip flexors'], confidence: 'media', reason: 'extension de rodilla en silla' },

  // --- CARDIO ---
  { id: 'burpee', family: 'cardio', category: ['cardio'], match: /burpee/, primary: ['quadriceps', 'chest'], secondary: ['core', 'shoulders', 'glutes'], confidence: 'media', reason: 'burpee: cuerpo completo' },
  { id: 'quick-feet', family: 'cardio', category: ['cardio'], match: /quick feet/, primary: ['calves', 'quadriceps'], secondary: ['hamstrings'], confidence: 'alta', reason: 'carrera en el sitio: piernas' },
  { id: 'run', family: 'cardio', category: ['cardio'], match: /(run|sprint)/, primary: ['quadriceps', 'hamstrings'], secondary: ['calves', 'glutes'], confidence: 'alta', reason: 'carrera: piernas' },
  { id: 'hook', family: 'cardio', category: ['cardio'], match: /hook/, primary: ['shoulders', 'obliques'], secondary: ['core', 'chest'], confidence: 'media', reason: 'gancho de boxeo: hombro y rotacion' },

  // --- SKILL ---
  { id: 'handstand', family: 'skill', category: ['skill'], match: /handstand/, primary: ['shoulders', 'core'], secondary: ['triceps', 'chest'], confidence: 'alta', reason: 'equilibrio invertido: hombros y core' },
  { id: 'maltese', family: 'skill', category: ['skill'], match: /maltese/, primary: ['shoulders', 'chest'], secondary: ['triceps', 'core'], confidence: 'alta', reason: 'isometria de empuje en anillas' },
  { id: 'stalder', family: 'skill', category: ['skill'], match: /stalder/, primary: ['shoulders', 'triceps'], secondary: ['chest', 'core'], confidence: 'alta', reason: 'press de hombro en anillas' },
  { id: 'skin-the-cat', family: 'skill', category: ['skill'], match: /skin the cat/, primary: ['shoulders', 'lats'], secondary: ['core', 'triceps'], confidence: 'media', reason: 'rotacion colgada: hombros y dorsal' },
  { id: 'back-lever', family: 'skill', category: ['skill'], match: /back lever/, primary: ['lats', 'shoulders'], secondary: ['core', 'biceps'], confidence: 'media', reason: 'palanca trasera: dorsal y hombros' },
  { id: 'flag', family: 'skill', category: ['skill'], match: /flag/, primary: ['obliques', 'shoulders'], secondary: ['core', 'lats'], confidence: 'media', reason: 'bandera humana: oblicuos y hombros' },
];

const conflicts: { match: RegExp; reason: string }[] = [
  { match: /push up to side plank/, reason: 'conflicto: empuje (push-up) y plancha lateral en el mismo movimiento' },
  { match: /push and pull/, reason: 'conflicto: empuje y traccion en el mismo nombre' },
  { match: /push to run/, reason: 'conflicto: empuje y carrera en el mismo nombre' },
  { match: /bridge mountain climber/, reason: 'conflicto: puente de gluteos y mountain climber' },
];

function norm(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function sanitize(primary: string[], secondary: string[]) {
  const p = Array.from(new Set(primary)).slice(0, 2);
  const s = Array.from(new Set(secondary))
    .filter((m) => !p.includes(m))
    .slice(0, 4);
  return { primary: p, secondary: s };
}

export function classify(input: ExerciseInput): Classification {
  const name = norm(input.name_en);
  const category = (input.category || '').toLowerCase();
  const instructions = norm((input.instructions_en || []).join(' '));

  for (const c of conflicts) {
    if (c.match.test(name)) {
      return {
        proposed: { primary: [], secondary: [] },
        confidence: 'baja',
        reason: c.reason,
        ruleId: null,
      };
    }
  }

  const matches = rules.filter((r) => {
    if (r.category && !r.category.includes(category) && !r.anyCategory) {
      return false;
    }
    return r.match.test(name) || (r.id === 'squat-lunge' && instructions.includes('squat'));
  });

  if (matches.length === 0) {
    return {
      proposed: { primary: [], secondary: [] },
      confidence: 'baja',
      reason: `sin regla para "${input.name_en}" (categoria ${category || 'desconocida'})`,
      ruleId: null,
    };
  }

  const chosen = matches[0];
  if (!chosen.compound) {
    const other = matches.find((r) => r.family !== chosen.family);
    if (other) {
      return {
        proposed: { primary: [], secondary: [] },
        confidence: 'baja',
        reason: `conflicto: ${chosen.id} (${chosen.family}) vs ${other.id} (${other.family})`,
        ruleId: null,
      };
    }
  }

  return {
    proposed: sanitize(chosen.primary, chosen.secondary),
    confidence: chosen.confidence,
    reason: chosen.reason,
    ruleId: chosen.id,
  };
}
