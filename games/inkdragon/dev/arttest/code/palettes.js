// Colour genes. A palette is picked per monster; parts keep their own colours.
const PART = { horn: '#d9c193', ice: '#cfe3f1', wing: ['#7f8fa8', '#efe5d2'] };

export const CAT = {
  silver: { fur: '#a3abbd', stripe: '#3e4352', cream: '#f1e9d6', iris: '#e3a136', nose: '#d99488', innerEar: '#e8b4a6', ...PART },
  ginger: { fur: '#e2a464', stripe: '#a85a24', cream: '#f8eedb', iris: '#7fb35a', nose: '#d98478', innerEar: '#f0b9a0', ...PART },
  snow: { fur: '#ebe7df', stripe: '#9ba3b0', cream: '#fffbf2', iris: '#5fa3dc', nose: '#e0a3a8', innerEar: '#f1c3c3', ...PART, horn: '#b9c6d6' },
  smoke: { fur: '#55535f', stripe: '#24232a', cream: '#b4adb0', iris: '#f0c548', nose: '#8a6f78', innerEar: '#b98f98', ...PART, horn: '#c9b07a' },
  lilac: { fur: '#bba8cc', stripe: '#6c5784', cream: '#f5eef4', iris: '#ea9a52', nose: '#d8909f', innerEar: '#f0bccb', ...PART, wing: ['#8b74a8', '#f4ecf2'] },
  sand: { fur: '#e2c486', stripe: '#4c3a26', cream: '#fbf3df', iris: '#b5772f', nose: '#c88a74', innerEar: '#ecc0a2', ...PART },
  mint: { fur: '#a9cbb8', stripe: '#3f6b5d', cream: '#f2f2e2', iris: '#e8a33c', nose: '#d99a90', innerEar: '#efc3b4', ...PART, wing: ['#5f8f86', '#f1ead6'] },
};

export const FROG = {
  olive: { skin: '#9ca86b', spot: '#56622f', belly: '#efe0b2', iris: '#e7a83a', ...PART },
  teal: { skin: '#62aaa1', spot: '#2e6162', belly: '#ecf0d6', iris: '#f0c043', ...PART },
  ember: { skin: '#d95c40', spot: '#2c2a31', belly: '#f4d9a8', iris: '#f2c94c', ...PART },
  azure: { skin: '#5b8fcf', spot: '#1f2c4a', belly: '#d7e5f1', iris: '#f0b33c', ...PART },
  violet: { skin: '#9c7bbb', spot: '#563a76', belly: '#f2e3ef', iris: '#f3cb52', ...PART },
  gold: { skin: '#e6bb4a', spot: '#9e6a1a', belly: '#fbf1cf', iris: '#5d8f3c', ...PART },
};
