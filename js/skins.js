/**
 * GravityX cute mascot skins catalog.
 * All drawn procedurally at any DPI with crisp vector art.
 */
(function (global) {
  'use strict';

  const SKINS = [
    {
      id: 'pip',
      name: 'Pip',
      cost: 0,
      bodyTop: '#60a5fa',
      bodyBottom: '#38bdf8',
      belly: '#e0f2fe',
      outline: '#1e3a8a',
      cheek: '#ff8fab',
      accessory: 'antenna',
      accent: '#fde047',
      trail: ['#38bdf8', '#a78bfa', '#f472b6', '#fde047'],
    },
    {
      id: 'mochi',
      name: 'Mochi',
      cost: 30,
      bodyTop: '#fb7185',
      bodyBottom: '#f472b6',
      belly: '#ffe4e6',
      outline: '#831843',
      cheek: '#ffb703',
      accessory: 'bunny',
      accent: '#fff1f2',
      trail: ['#f472b6', '#fda4af', '#fde047', '#ffffff'],
    },
    {
      id: 'yuzu',
      name: 'Yuzu',
      cost: 75,
      bodyTop: '#facc15',
      bodyBottom: '#fb923c',
      belly: '#fef9c3',
      outline: '#78350f',
      cheek: '#ff758f',
      accessory: 'sprout',
      accent: '#4ade80',
      trail: ['#fde047', '#fb923c', '#86efac', '#ffffff'],
    },
    {
      id: 'matcha',
      name: 'Matcha',
      cost: 130,
      bodyTop: '#34d399',
      bodyBottom: '#10b981',
      belly: '#d1fae5',
      outline: '#064e3b',
      cheek: '#fb7185',
      accessory: 'bear',
      accent: '#6ee7b7',
      trail: ['#34d399', '#5eead4', '#fde047', '#ffffff'],
    },
    {
      id: 'taro',
      name: 'Taro',
      cost: 200,
      bodyTop: '#c084fc',
      bodyBottom: '#818cf8',
      belly: '#f3e8ff',
      outline: '#3b0764',
      cheek: '#f9a8d4',
      accessory: 'cat',
      accent: '#f472b6',
      trail: ['#c084fc', '#f472b6', '#38bdf8', '#fef08a'],
    },
    {
      id: 'nova',
      name: 'Nova',
      cost: 320,
      bodyTop: '#fef08a',
      bodyBottom: '#f59e0b',
      belly: '#ffffff',
      outline: '#713f12',
      cheek: '#fb7185',
      accessory: 'crown',
      accent: '#fde047',
      trail: ['#f472b6', '#fb923c', '#fde047', '#34d399', '#38bdf8', '#c084fc'],
    },
  ];

  function getSkinById(id) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  global.GRAVITYX_SKINS = {
    list: SKINS,
    getById: getSkinById,
  };
})(window);
