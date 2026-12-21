"""Exercise the handlers with temporary databases and no browser or network."""
import io
import json
import tempfile
import unittest
from email.message import Message
from pathlib import Path
from unittest.mock import Mock, patch
import server


class DemoTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        path = patch.object(server, 'DB', Path(tmp.name) / 'test.sqlite')
        path.start()
        self.addCleanup(path.stop)
        server.init()

    def call(self, path, data=None, origin='http://127.0.0.1:8765'):
        h = object.__new__(server.Handler)
        h.headers = Message()
        h.headers['Host'] = '127.0.0.1:8765'
        h.headers['Origin'] = origin
        h.headers['Content-Type'] = 'application/json'
        h.path = path
        h.send = Mock()
        h.send_error = Mock()
        if data is not None:
            payload = json.dumps(data).encode()
            h.rfile = io.BytesIO(payload)
            h.headers['Content-Length'] = str(len(payload))
            h.do_POST()
        else:
            h.do_GET()
        if h.send_error.called:
            return h.send_error.call_args.args[0]
        return h.send.call_args.kwargs.get('status', h.send.call_args.args[0])

    def test_persist(self):
        key = self.call('/slots', {'time':'09:00'})['id']
        self.assertIn(dict(id=key,time='09:00'), self.call('/data')['slots'])
        a = self.call('/book', {'slot_id':key})['id']
        self.assertEqual(self.call('/book', {'slot_id':key}),409)
        self.assertEqual(self.call('/decide', dict(id=a,role='patient',status='confirmed')),403)
        self.assertEqual(self.call('/decide', dict(id=a,role='doctor',status='confirmed')),{'id':a})
        self.assertEqual(self.call('/decide', dict(id=a,role='admin',status='rejected')),409)
        server.init()
        with server.database() as db:
            self.assertEqual(db.execute('SELECT status FROM appointments WHERE id=?',(a,)).fetchone()[0],'confirmed')
            db.execute("INSERT INTO slots(time) VALUES ('17:00')")
        self.assertEqual(self.call('/data')['slots'][-1]['time'],'17:00')
        self.call('/decide', dict(id=a,role='doctor',status='completed'))
        self.assertEqual(self.call('/data')['appointments'][0]['status'],'completed')

    def test_cancel(self):
        for role,status in [('patient','cancelled'),('admin','rejected')]:
            a = self.call('/book', {'slot_id':1})['id']
            self.assertEqual(self.call('/decide', dict(id=a,role=role,status=status)),{'id':a})
        self.assertEqual(len(self.call('/data')['appointments']),2)

    def test_race(self):
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(2) as workers:
            bookings = list(workers.map(lambda i:self.call('/book', {'slot_id':1}), range(2)))
            self.assertEqual(bookings.count(409),1)
            a = self.call('/data')['appointments'][0]['id']
            choices = [('admin','confirmed'), ('doctor','rejected')]
            results = list(workers.map(lambda x:self.call('/decide',dict(id=a,role=x[0],status=x[1])),choices))
            self.assertEqual(results.count(409),1)
            self.assertIn({'id':a},results)

    def test_invalid(self):
        self.assertEqual(self.call('/slots', {'time':'25:60'}),409)
        self.assertEqual(self.call('/slots', {'time':'09:00'},'https://example.org'),403)
        self.assertEqual(self.call('/book', {'slot_id':999}),409)
        self.assertEqual(len(self.call('/data')['slots']),5)

    def test_static(self):
        for f in ['/','/style.css','/bundle.js']:
            self.assertGreater(len(self.call(f)),100)
        self.assertEqual(self.call('/medicare.sqlite'),404)


if __name__ == '__main__':
    unittest.main()
