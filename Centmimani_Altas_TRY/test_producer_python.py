'''
test_producer_python.py

producer self test Python version
'''
import os
from os import sys
from shutil import copyfile
import time
import datetime
from enum import Enum
from multiprocessing import Pool
import random
import string
import argparse
sys.path.append (os.getcwd())
from py_producer import PyProducer

class Dest(Enum):
    ''' kafka topic '''
    def __str__(self):
        return str(self.value)
    DEFAULT_TOPIC = 0
    SPECIFIED_TOPIC = 1

class MsgType(Enum):
    ''' producer msg type '''
    def __str__(self):
        return str(self.value)
    TEXT = 0
    BLOB = 1
    FILE = 3
    LOG = 4
    M2M_DATA = 5
    TS_DATA = 6
    RC_SIG = 7
    HEARTBEAT = 8
    GROUNDTRUTH = 9

class Scenario(Enum):
    ''' test scenario '''
    def __str__(self):
        return str(self.value)
    TEXT = 0
    BLOB = 1
    FILE = 3
    LOG = 4
    M2M_DATA = 5
    TS_DATA = 6
    TS_MSG = 7
    RC_SIG = 8
    GROUNDTRUTH = 9
    PACKING = 10

EDGE_TOKEN = 'TEST'
MODEL_TOKEN = 'a606abfbbdde4cfe5da39df35bd0f8af'
KAFKA_KEY = "TestProducer_Python"
CUSTOM_INFO = "{\"module_name\":\"TEST\"}"

def datetime_str():
    ''' datetime to str '''
    try:
        return datetime.datetime.now().strftime("%H:%M:%S.%f")[:-3]
    except Exception as ex:
        print("{}".format(repr(ex)))
        return ""

def dummy_msg(msg_template, pid, i, timestamp):
    ''' generate dummy msg '''
    dummy = msg_template
    dummy = dummy.replace("REPLACE_ID", str(pid))
    dummy = dummy.replace("REPLACE_SEED", str(i))
    dummy = dummy.replace("REPLACE_TS", str(timestamp))
    return dummy

def dummy_file(template_file, i):
    ''' generate dummy file '''
    filename, file_extension = os.path.splitext(template_file)
    dummy = filename + "{:05d}".format(i) + file_extension
    copyfile(template_file, dummy)
    return dummy

def send(rounds, scenario, delay, threshold, msg_template,
         template_file=None, raw_data=None, data_length=0):
    ''' send any type of data '''
    try:
        pid = os.getpid()
        producer = PyProducer()
        '''
        ret = producer.set_topic("cambrian_"+MODEL_TOKEN)
        if ret != 0:
            print(pid, "set_topic:", ret)
            return ret
        '''
        ret = producer.set_deviceid("TestProducer_Python")
        if ret != 0:
            print(pid, "set_deviceid:", ret)
            return ret
        ret = producer.update_conf("client_timeout", "100")
        if ret != 0:
            print(pid, "update_conf:", ret)
            return ret
        ret = producer.opmode(0)
        if ret != 0:
            print(pid, "opmode:", ret)
            return ret

        for i in range(1, rounds+1):
            start_time = datetime.datetime.now()
            payload_s = dummy_msg(msg_template, pid, i, start_time)
            if scenario in [Scenario.FILE,
                             Scenario.LOG,
                             Scenario.M2M_DATA,
                             Scenario.TS_DATA,
                             Scenario.PACKING]:
                payload_f = dummy_file(template_file, i)

            if scenario == Scenario.TEXT:
                ret = producer.send_msg_w_prj_token(payload_s, EDGE_TOKEN)
            if scenario == Scenario.BLOB:
                ret = producer.send_blob(raw_data, data_length, "blob_"+str(i)+".png")
            if scenario == Scenario.FILE:
                ret = producer.send_file(payload_f, KAFKA_KEY)
            if scenario == Scenario.LOG:
                ret = producer.send_log(payload_f, KAFKA_KEY)
            if scenario == Scenario.M2M_DATA:
                ret = producer.send_m2m_data_w_prj_token(payload_f, payload_s, EDGE_TOKEN)
            if scenario == Scenario.TS_DATA:
                ret = producer.send_ts_data(payload_f, payload_s)
            if scenario == Scenario.TS_MSG:
                ret = producer.send_ts_msg(payload_s)
            if scenario == Scenario.RC_SIG:
                ret = producer.send_rc_signal(payload_s)
            if scenario == Scenario.GROUNDTRUTH:
                file_token = producer.get_token()
                ret = producer.send_data(payload_s, 0,
                                         Dest.DEFAULT_TOPIC.value, MsgType.TEXT.value,
                                         EDGE_TOKEN, file_token, '', CUSTOM_INFO)
                if ret == 0:
                    ret = producer.send_data(raw_data, data_length,
                                         Dest.DEFAULT_TOPIC.value, MsgType.BLOB.value,
                                         EDGE_TOKEN, file_token, str(pid)+"_"+str(i)+".png", CUSTOM_INFO)
                payload_s2 = dummy_msg(msg_template, pid, i,
                                       start_time+datetime.timedelta(milliseconds=1))
                if ret == 0:
                    ret = producer.send_data(payload_s2, 0,
                                         Dest.DEFAULT_TOPIC.value, MsgType.GROUNDTRUTH.value,
                                         MODEL_TOKEN, file_token, '', CUSTOM_INFO)
            if scenario == Scenario.PACKING:
                ret = producer.send_m2m_data_w_prj_token_ex(payload_f, payload_s, MODEL_TOKEN, Dest.SPECIFIED_TOPIC.value)

            end_time = datetime.datetime.now()
            delta = int((end_time - start_time).total_seconds() * 1000)
            if ret != 0 or threshold < delta:
                print("r(pid): {}({}), test: {}, ret: {:5}, elapsed: {:5}, ts: {}".format(
                      i, pid, scenario.name, ret, delta, datetime_str()))
            time.sleep(delay/1000)

        return ret

    except Exception as ex:
        print("{}".format(repr(ex)))
        return -1


def main():
    ''' main '''

    scenario_str = ""
    for i in Scenario:
        scenario_str += i.name+'('+str(i.value)+'); '

    parser = argparse.ArgumentParser(description='Python test producer')
    parser.add_argument('-r', metavar='rounds', type=int, default=1, help='test rounds')
    parser.add_argument('-d', metavar='delay', type=int, default=1000,
                        help='delay(ms) between each round')
    parser.add_argument('-s', metavar='size', type=int, default=900, help='data size')
    parser.add_argument('-t', metavar='test scenario', type=int, default=0, help='scenario: ' + scenario_str)
    parser.add_argument('-l', metavar='threshold', type=int, default=10, help='log threshold(ms)')
    parser.add_argument('-c', metavar='concurrency', type=int, default=1,
                        help='concurrrent process')
    parser.add_argument('-e', metavar='exit', type=bool, default=False, help='destroy after test')
    args = parser.parse_args()

    rounds = args.r
    delay = args.d
    data_size = args.s
    scenario = Scenario(args.t)
    threshold =args.l
    proc_c = args.c
    b_exit = args.e

    print("Rounds:", rounds, ", Delay(ms):", delay, ", #proc:",
          proc_c, ", size(B):", data_size, ", test scenario:", scenario.name,
          ", Destroy:", b_exit, datetime_str())
    producer = PyProducer()
    print("producer ver:", producer.get_ver())

    msg_template = """{\"test_data\" :
            {
            \"thread_id\" : REPLACE_ID,
            \"seed\" : \"REPLACE_SEED\",
            \"message\" : \"REPLACE_MSG\",
            \"create_date\" : {\"$date\": REPLACE_TS}
            }
        }"""
    msg_template = msg_template.replace("REPLACE_MSG", ''.join(random.choices(
                                        string.ascii_lowercase + string.digits, k=data_size)))

    file_dir = "./raw"
    template_file = os.path.abspath(os.path.join(file_dir, os.listdir(file_dir)[0]))
    file_length = os.path.getsize(template_file)
    with open(template_file, 'rb') as file:
        raw_data = file.read()
    print("data size(KB):", file_length/1000)

    test_start = datetime.datetime.now()
    pool_result = []
    with Pool(processes = 20) as pool:
        for i in range(1, proc_c+1):
            ret = pool.apply_async(send,
                                (rounds, scenario, delay, threshold,
                                msg_template, template_file,
                                raw_data, file_length,))
            pool_result.append(ret)
        pool.close()
        pool.join()

    test_end = datetime.datetime.now()
    print("test time(ms):", (test_end - test_start).total_seconds() * 1000)

    if b_exit:
        time.sleep(1)
        ret = producer.destroy()
        print(datetime_str(), "destroy:", ret)

    ret_sum = 0
    for ret in pool_result:
        ret_sum += ret.get()
    return ret_sum

if __name__ == '__main__':
    sys.exit(main ())
