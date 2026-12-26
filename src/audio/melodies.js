// Une ligne par voix. Les nombres sont des notes MIDI, null marque un silence.
// Une ligne vide coupe cette voix. Les motifs bouclent au rythme des mécanismes.
const machineMotifs = [
  // Machine I - Pression
  [50, 53, 62, 57, 56, 57, 53, 52, 50, 57, 68, 70, 69, 53, 50, 56],
  // Machine II - Cuve
  [74, 69, 77, 76, 69, 74, 79, 69],
  // Machine III - Souffle
  [38, 38, 34, 36, 38, 41, 34, 33],
  // Chambre et transmission
  [81, 77, 76, 74, 73, 82, 79, 77],
  // Salle - chaîne de déclenchement
  [50, 57, 62, 64, 65, 69, 72, 69, 65, 64, 57, 74],
];

// Carillon d'activation partagé. Chaque paire donne une fréquence en Hz et une durée en secondes.
const machineChime = [
  [415, 0.5],
  [622, 0.8],
  [830, 0.34],
];
