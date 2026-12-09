import { Subject, of } from 'rxjs';
import { ScriptRunComponent } from './script-run.component';
import type { ScriptManifest } from '../../core/models/manifest.model';
import type { RunLogEvent } from '../../core/models/run.model';
import type { RunsService } from '../../core/services/runs.service';
import type { OutputsService } from '../../core/services/outputs.service';

describe('ScriptRunComponent noVNC lifecycle', () => {
  let component: ScriptRunComponent;
  let events: Subject<RunLogEvent>;
  let popup: Window;

  beforeEach(() => {
    events = new Subject<RunLogEvent>();
    const runsService = jasmine.createSpyObj<RunsService>('RunsService', ['watchLogs']);
    runsService.watchLogs.and.returnValue(events.asObservable());
    const outputsService = jasmine.createSpyObj<OutputsService>('OutputsService', ['list']);
    outputsService.list.and.returnValue(of([]));

    component = new ScriptRunComponent(null!, null!, runsService, outputsService);
    component.manifest.set({
      id: 'multi_search_parser',
      execution: { headless: false }
    } as ScriptManifest);
    component['watchRun']('run-id');

    popup = {
      closed: false,
      opener: null,
      focus: jasmine.createSpy('focus'),
      close: jasmine.createSpy('close')
    } as unknown as Window;
    spyOn(window, 'open').and.returnValue(popup);
    component.openNovnc();
  });

  afterEach(() => component.ngOnDestroy());

  it('closes noVNC after the multi parser finishes successfully', () => {
    events.next({ type: 'exit', status: 'finished', at: new Date().toISOString() });
    expect(popup.close).toHaveBeenCalled();
  });

  for (const status of ['failed', 'stopped'] as const) {
    it(`keeps noVNC open when the run is ${status}`, () => {
      events.next({ type: 'exit', status, at: new Date().toISOString() });
      expect(popup.close).not.toHaveBeenCalled();
    });
  }

  it('reuses the existing noVNC tab instead of opening duplicates', () => {
    component.openNovnc();
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(popup.focus).toHaveBeenCalled();
  });
});
