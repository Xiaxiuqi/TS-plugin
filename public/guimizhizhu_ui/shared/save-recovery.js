(() => {
  'use strict';
  // Shared save/inspect state machine: pending -> uncertain -> saved | pending | conflict.
  // A failed read-back only allows inspection; retry is allowed only after confirming nothing was written.
  const KEY = 'cryptLord.saveRecovery';
  const root = (window.cryptLord = window.cryptLord || {});
  const contract = root.contract;
  const modules = (root.__stage1Modules = root.__stage1Modules || Object.create(null));
  if (!contract) throw Error('保存恢复契约尚未加载');
  if (modules[KEY]) { contract.initializeGlobal(KEY, modules[KEY]); return; }

  function create({
    enqueue, verify, write, inspect, pending, isConflict, text,
    onSaved = value => value, inspected = response => response, finish = () => {}, retry = () => {},
  }) {
    let phase = 'pending', running = false, submitted = false, result, failure;
    const waiting = warning => ({ ...pending(), pending: true, warning });
    async function inspectResult() {
      await verify();
      const actual = await inspect();
      await verify();
      if (actual.saved) {
        phase = 'saved'; finish();
        result = onSaved(actual.result, failure);
        return result;
      }
      if (actual.unchanged) {
        phase = 'pending'; retry();
        if (failure) { const error = failure; failure = null; throw error; }
        return waiting(text.unchanged);
      }
      phase = 'conflict'; finish();
      return waiting(text.conflict);
    }
    function run(action) {
      if (running) return Promise.reject(Error(text.busy));
      if (phase === 'saved') return Promise.resolve(result);
      if (phase === 'conflict') return Promise.reject(Error(text.invalid));
      running = true;
      return enqueue(async () => {
        try { return await action(); }
        catch (error) {
          if (isConflict(error)) { phase = 'conflict'; if (submitted) finish(); }
          throw error;
        } finally { running = false; }
      });
    }
    return Object.freeze({
      status: () => ({ phase, running }),
      save: () => run(async () => {
        if (phase === 'uncertain') throw Error(text.uncertain);
        await verify(); submitted = false; failure = null;
        try {
          const unchanged = await write(() => { submitted = true; phase = 'uncertain'; });
          if (unchanged) { phase = 'saved'; finish(); result = unchanged; return result; }
          if (!submitted) return waiting(text.notSubmitted);
        } catch (error) { if (!submitted) throw error; failure = error; }
        try { return await inspectResult(); }
        catch (error) {
          if (phase !== 'uncertain') throw error;
          return waiting(text.recheckFailed(error));
        }
      }),
      inspect: () => run(async () => {
        // A failed read is not evidence that the previous write failed.
        if (!submitted) { await verify(); return waiting('尚未提交，可重试原结果'); }
        return inspected(await inspectResult(), phase);
      }),
    });
  }

  // Editor transactions reject on an unconfirmed save instead of returning a pending UI result.
  function createChecked({ enqueue, valid, write, inspect, prefix, busyMessage, unchanged, conflict,
    onSaved = (value, failure) => ({ ...value, recovered: Boolean(failure) }),
    replay = value => ({ ...value, recovered: true }), inspectSaved = true }) {
    let phase = 'pending', busy = false, result, failure;
    const check = () => {
      try { valid(); } catch (error) { phase = 'conflict'; throw error; }
    };
    const confirm = async () => {
      check();
      let actual;
      try { actual = await inspect(); }
      catch (error) {
        check(); phase = error.conflict ? 'conflict' : 'uncertain';
        throw Error(`${prefix}状态待核对，未重复提交：${error.message || error}`);
      }
      check();
      if (actual.saved) {
        result = onSaved(actual.result, failure); phase = 'saved'; return result;
      }
      phase = actual.unchanged ? 'pending' : 'conflict';
      throw Error(actual.unchanged ? unchanged(failure) : conflict);
    };
    const run = action => {
      if (busy) return Promise.reject(Error(busyMessage));
      busy = true;
      return enqueue(action).finally(() => { busy = false; });
    };
    return Object.freeze({
      status: () => ({ phase, busy }),
      save: () => run(async () => {
        check();
        if (phase === 'saved') return replay(result);
        if (phase !== 'pending') throw Error('当前不能重试保存，请先核对保存或重新读取');
        phase = 'saving'; failure = null;
        try {
          const immediate = await write(() => { check(); phase = 'uncertain'; });
          if (phase === 'saving') {
            if (!immediate) throw Error('宿主未执行保存回调，本次结果已保留，可重试保存');
            phase = 'saved'; result = immediate; return result;
          }
        } catch (error) {
          check();
          if (phase !== 'uncertain') { phase = error.conflict ? 'conflict' : 'pending'; throw error; }
          failure = error;
        }
        return confirm();
      }),
      inspect: () => run(async () => {
        if (inspectSaved) { check(); if (phase === 'saved') return replay(result); }
        if (phase !== 'uncertain') throw Error('当前无需核对保存');
        return confirm();
      }),
    });
  }

  const api = Object.freeze({
    status: () => Object.freeze({ key: KEY, ready: true }),
    create, createChecked,
    dispose() {
      try { contract.releaseGlobal(KEY, api); } catch { /* Loader owns final cleanup. */ }
      if (modules[KEY] === api) delete modules[KEY];
      return true;
    },
  });
  modules[KEY] = api;
  contract.initializeGlobal(KEY, api);
})();
