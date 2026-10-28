import { MapZone } from '../../../../../src/app/features/chess-runner/models/pack.model';
import { currentZoneId, isZoneReached, zoneIndexForChapter, zoneNodeStates } from '../../../../../src/app/features/chess-runner/utils/runner-world.util';

const zone = (id: string, points: number): MapZone => ({
  id,
  name: id,
  boss: null,
  darkness: 0,
  scene: null,
  ambient: [],
  points: Array.from({ length: points }, (_, i) => ({ x: i, y: i, kind: 'pattern', order: i + 1 })),
});

// 3 zonas de 4, 4 y 2 puntos = 10 puntos para 5 capítulos (cada capítulo avanza 2 puntos)
const zones = [zone('1', 4), zone('2', 4), zone('3', 2)];

describe('runner-world.util', () => {
  describe('zoneNodeStates', () => {
    it('al empezar, el primer punto es el actual y todo lo demás sigue cerrado', () => {
      const states = zoneNodeStates(zones, 0, 5, []);
      expect(states['1']).toEqual(['current', 'locked', 'locked', 'locked']);
      expect(states['2']).toEqual(['locked', 'locked', 'locked', 'locked']);
    });

    it('reparte el avance en proporción y cruza de una zona a la siguiente', () => {
      const states = zoneNodeStates(zones, 3, 5, [3, 2, 1]);
      // 3 capítulos de 5 → 6 de 10 puntos hechos, el séptimo es el actual
      expect(states['1']).toEqual(['done3', 'done3', 'done2', 'done2']);
      expect(states['2']).toEqual(['done1', 'done1', 'current', 'locked']);
      expect(states['3']).toEqual(['locked', 'locked']);
    });

    it('con las estrellas que falten usa el sprite hecho más sencillo', () => {
      expect(zoneNodeStates(zones, 1, 5, [])['1']).toEqual(['done1', 'done1', 'current', 'locked']);
    });

    it('con la ronda terminada deja todos los puntos hechos', () => {
      const states = zoneNodeStates(zones, 5, 5, [3, 3, 3, 3, 3]);
      expect(Object.values(states).flat().every((s) => s === 'done3')).toBe(true);
    });

    it('sin zonas, sin capítulos o con datos raros no rompe', () => {
      expect(zoneNodeStates([], 2, 5, [])).toEqual({});
      expect(zoneNodeStates(zones, 2, 0, [])['1']).toEqual(['locked', 'locked', 'locked', 'locked']);
      expect(zoneNodeStates(zones, -4, 5, [])['1'][0]).toBe('current');
    });
  });

  describe('currentZoneId / isZoneReached', () => {
    it('empieza en la zona del punto actual', () => {
      const states = zoneNodeStates(zones, 3, 5, []);
      expect(currentZoneId(zones, states)).toBe('2');
    });

    it('con la ronda terminada se queda en la última zona', () => {
      expect(currentZoneId(zones, zoneNodeStates(zones, 5, 5, []))).toBe('3');
    });

    it('sin zonas no hay ninguna', () => {
      expect(currentZoneId([], {})).toBeNull();
    });

    it('una zona está al alcance si algún punto suyo ya no está cerrado', () => {
      const states = zoneNodeStates(zones, 3, 5, []);
      expect(isZoneReached(states, '2')).toBe(true);
      expect(isZoneReached(states, '3')).toBe(false);
      expect(isZoneReached(states, 'x')).toBe(false);
    });
  });

  describe('zoneIndexForChapter (el fondo de la carrera)', () => {
    const puntos = zones.map((z) => z.points.length);

    it('cae en la misma zona que el punto actual del mapa', () => {
      for (let capitulo = 0; capitulo <= 5; capitulo++) {
        const states = zoneNodeStates(zones, capitulo, 5, []);
        expect(zones[zoneIndexForChapter(puntos, capitulo, 5)].id).toBe(currentZoneId(zones, states));
      }
    });

    it('con el mapa real (8, 8, 8, 8, 7, 7, 9 puntos y 20 capítulos) cada zona tiene sus capítulos', () => {
      const mapa = [8, 8, 8, 8, 7, 7, 9];
      const zonaDe = Array.from({ length: 20 }, (_, c) => zoneIndexForChapter(mapa, c, 20) + 1);
      expect(zonaDe).toEqual([1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 7, 7, 7]);
    });

    it('con la ronda terminada se queda en la última zona; sin zonas o sin capítulos, ninguna', () => {
      expect(zoneIndexForChapter(puntos, 9, 5)).toBe(2);
      expect(zoneIndexForChapter([], 2, 5)).toBe(-1);
      expect(zoneIndexForChapter(puntos, 2, 0)).toBe(-1);
      expect(zoneIndexForChapter(puntos, -3, 5)).toBe(0);
    });
  });
});
