import os,tempfile
os.environ.pop('DATABASE_URL',None)
os.environ.pop('RAILRADAR_API_KEY',None)
tmp=tempfile.TemporaryDirectory()
os.environ['RV_DB']=tmp.name+'/test.db'
from fastapi.testclient import TestClient
from server import app
def test_booking():
    a,b=[TestClient(app,headers={'X-Rail':'1'}) for _ in range(2)]
    for client,user in [(a,'alpha'),(b,'bravo')]:
        assert client.post('/api/register',json=dict(name=user,password='local-example')).is_success
    q=dict(number='00001',date='2099-02-01',to='NDLS',cls='1A',person='Guest',age=21,title='Sample',start='10:00',end='15:00',amount=450,payment='approved')
    q['from']='JP'
    def book(i,s,client=a,**kw):
        return client.post('/api/reserve',json=q|dict(seat=s,ref=f'test-ref-{i}')|kw)
    assert book(0,1,payment='declined').status_code==400
    for i in range(1,16): assert book(i,i if i<=12 else None).is_success
    assert book(20,1,b).status_code==409
    assert b.get('/tickets/1.pdf').status_code==404
    assert b.post('/api/cancel',json={'id':1}).status_code==400
    def state():return a.post('/api/state',json={}).json()['trips']
    assert state()[0]['status']=='WL 1'
    assert a.post('/api/cancel',json={'id':1}).is_success
    assert state()[2]['seat']==1 and state()[0]['status']=='RAC 2'
    assert a.get('/tickets/13.pdf').content.startswith(b'%PDF')
    assert a.post('/api/track',json={'number':'14710'}).status_code==503
    a.post('/api/logout',json={})
    assert a.post('/api/state',json={}).status_code==403
if __name__=='__main__':test_booking();print('Passed')
