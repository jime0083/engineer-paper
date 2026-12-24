import { renderHook } from '@testing-library/react';
import { FormProvider, useFormContext } from './FormContext';

/**
 * 新規作成時の職務経歴の初期値に、新項目（summary・scope・duties・phases）があること
 * （requirements.md §4b-1）
 */
describe('FormContext - workHistories の初期値', () => {
  it('新項目を持ち、description は無い', () => {
    const { result } = renderHook(() => useFormContext(), {
      wrapper: FormProvider,
    });

    const history = result.current.formData.workHistories[0];

    expect(history.summary).toBe('');
    expect(history.scope).toBe('');
    expect(history.duties).toBe('');
    expect(history.phases).toEqual([]);
    expect(history.description).toBeUndefined();
    expect(history.projectName).toBe('');
  });
});
