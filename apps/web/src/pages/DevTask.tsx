import { skillById, taskById } from '@lumen/content';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { SeeIt } from '../player/SeeIt.tsx';
import Practice from './Practice.tsx';

/** Opens any task directly. Only in development and in the tests. */
export default function DevTask() {
  const { id = '', mode = 'alone' } = useParams();
  const go = useNavigate();
  const [reached, setReached] = useState(false);
  const task = taskById(id);
  if (!task) return <p>There is no task {id}.</p>;
  const day = skillById(id.split('.')[0] ?? '')?.day ?? 1;
  if (mode === 'see') {
    return (
      <SeeIt task={task} day={day} looks={undefined} mode="See it" leave={() => void go('/')} finished={(pc) => setReached(task.goal(pc).ok)}>
        {(done) => done && <span data-goal={reached ? 'reached' : 'missed'} />}
      </SeeIt>
    );
  }
  return <Practice task={task} day={day} mode={mode === 'help' ? 'help' : 'alone'} leave={() => void go('/')} next={() => void go('/')} />;
}
