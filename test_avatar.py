import unittest, sqlite3, base64
from avatar_store import avatar_request

class AvatarTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:')
        self.pixels=base64.b64encode(bytes([18,54,93])*(144**2)).decode()
    def call(self, action, user='user@example.com', **params):
        return avatar_request(self.db,user,{'action':action,**params})
    def test_private(self):
        self.assertEqual(self.call('save',rgb=self.pixels,shared=False,email='other@example.com')[0],200)
        self.assertEqual(self.call('get')[1]['rgb'],self.pixels)
        self.assertFalse(self.call('get','other@example.com')[1]['rgb'])
        self.assertFalse(self.call('lookup','other@example.com',emails=['user@example.com'])[1]['photos'])
    def test_shared_and_removed(self):
        self.call('save',rgb=self.pixels,shared=True)
        arg={'emails':['USER@example.com','absent@example.com']}
        photos=self.call('lookup','other@example.com',**arg)[1]['photos']
        self.assertEqual(list(photos),['user@example.com'])
        self.assertEqual(len(base64.b64decode(photos['user@example.com'])),48**2*3)
        self.assertFalse(self.call('lookup','other@outside.org',**arg)[1]['photos'])
        self.call('remove')
        self.assertFalse(self.call('lookup','other@example.com',**arg)[1]['photos'])
    def test_bad_input(self):
        for args in ({'rgb':'<svg>'},{'rgb':self.pixels,'shared':'true'},{'rgb':'abc'},{'rgb':None}):
            self.assertEqual(self.call('save',**args)[0],400)
        self.assertEqual(self.call('lookup',emails=['test']*17)[0],400)
        self.assertEqual(self.call('get','')[0],401)
if __name__=='__main__':unittest.main()
