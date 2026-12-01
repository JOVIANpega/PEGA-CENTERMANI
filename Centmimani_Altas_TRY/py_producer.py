'''
py_producer.py

python wrapper of producer DLL
'''
import sys
import platform
import os
import ctypes

class PyProducer():
    '''
    PyProducer
    '''

    pega_producer = None
    encode = sys.getdefaultencoding()

    def __init__(self):
        try:
            #print(platform.system(), platform.architecture()[0])

            if platform.system() == 'Windows':
                producer_lib = "pega_producer.dll"
                arch = "Win32" if platform.architecture()[0] == "32bit" else "x64"
                #print ('arch:', arch)

            if platform.system() == 'Linux':
                producer_lib = "pega_producer.so"
                arch = "i386" if platform.architecture()[0] == "32bit" else "amd64"

            producer_path = self.__find_lib__(os.path.dirname(__file__), producer_lib, arch)
            if producer_path is None:
                producer_path = self.__find_lib__(os.getcwd(), producer_lib, arch)

            print("Load:", producer_path)
            self.pega_producer = ctypes.cdll.LoadLibrary(producer_path)

            self.pega_producer.get_ver.restype = ctypes.c_char_p
            self.pega_producer.set_topic.argtypes = [ctypes.c_char_p]
            self.pega_producer.set_topic.restype = ctypes.c_int
            self.pega_producer.set_deviceid.argtypes = [ctypes.c_char_p]
            self.pega_producer.set_deviceid.restype = ctypes.c_int
            self.pega_producer.update_conf.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.update_conf.restype = ctypes.c_int
            self.pega_producer.opmode.argtypes = [ctypes.c_int]
            self.pega_producer.opmode.restype = ctypes.c_int

            self.pega_producer.send_data.argtypes = [ctypes.c_char_p, ctypes.c_uint64,
                                                     ctypes.c_int, ctypes.c_int,
                                                     ctypes.c_char_p, ctypes.c_char_p,
                                                     ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_data.restype = ctypes.c_int

            self.pega_producer.send_msg.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_msg.restype = ctypes.c_int
            self.pega_producer.send_msg_w_prj_token.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_msg_w_prj_token.restype = ctypes.c_int
            self.pega_producer.send_gt_w_prj_token.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_gt_w_prj_token.restype = ctypes.c_int
            self.pega_producer.send_file.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_file.restype = ctypes.c_int
            self.pega_producer.send_blob.argtypes = [ctypes.c_char_p, ctypes.c_uint64, ctypes.c_char_p]
            self.pega_producer.send_blob.restype = ctypes.c_int

            self.pega_producer.send_log.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_log.restype = ctypes.c_int
            self.pega_producer.send_m2m_data.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_m2m_data.restype = ctypes.c_int
            self.pega_producer.send_m2m_data_w_prj_token.argtypes = [ctypes.c_char_p,
                                                                     ctypes.c_char_p,
                                                                     ctypes.c_char_p]
            self.pega_producer.send_m2m_data_w_prj_token.restype = ctypes.c_int
            self.pega_producer.send_m2m_data_w_prj_token_ex.argtypes = [ctypes.c_char_p,
                                                                     ctypes.c_char_p,
                                                                     ctypes.c_char_p,
                                                                     ctypes.c_int]
            self.pega_producer.send_m2m_data_w_prj_token_ex.restype = ctypes.c_int
            self.pega_producer.send_ts_data.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_ts_data.restype = ctypes.c_int
            self.pega_producer.send_ts_msg.argtypes = [ctypes.c_char_p]
            self.pega_producer.send_ts_msg.restype = ctypes.c_int
            self.pega_producer.send_rc_signal.argtypes = [ctypes.c_char_p]
            self.pega_producer.send_rc_signal.restype = ctypes.c_int

            self.pega_producer.get_token.restype = ctypes.c_char_p
            self.pega_producer.send_msg_w_token.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_msg_w_token.restype = ctypes.c_int
            self.pega_producer.send_file_w_token.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
            self.pega_producer.send_file_w_token.restype = ctypes.c_int

            self.pega_producer.destroy.restype = ctypes.c_int

        except NameError as ex:
            print("pega_producer not found:", ex)
            sys.exit(1)
        except OSError as ex:
            print("Unable to load pega_producer:", ex)
            sys.exit(1)

    @staticmethod
    def __find_lib__(basedir, producer_lib, _arch):
        for root, _, files in os.walk(basedir):
            if producer_lib in files:
                return os.path.join(root, producer_lib)
        return None

    def get_ver(self):
        '''get_ver'''
        return self.pega_producer.get_ver().decode(self.encode)

    def initialize(self, is_test):
        '''deprecated'''
        return 0

    def set_topic(self, topic):
        '''set_topic'''
        return self.pega_producer.set_topic(bytes(topic, self.encode))

    def set_deviceid(self, dev_id):
        '''set_deviceid'''
        return self.pega_producer.set_deviceid(bytes(dev_id, self.encode))

    def update_conf(self, key, value):
        '''update_conf'''
        return self.pega_producer.update_conf(bytes(key, self.encode), bytes(value, self.encode))

    def opmode(self, mode):
        '''opmode'''
        return self.pega_producer.opmode(mode)

    def send_data(self, payload, length=0, dest=0, msg_type=0,
                  prj_token='', data_token='', digest='', custom_info=''):
        '''send_data'''
        payload = bytes(payload, self.encode) if msg_type != 1 else bytes(payload)
        return self.pega_producer.send_data(payload, length,
                                            dest, msg_type,
                                            bytes(prj_token, self.encode),
                                            bytes(data_token, self.encode),
                                            bytes(digest, self.encode),
                                            bytes(custom_info, self.encode))

    def send_msg(self, msg, key=''):
        '''send_msg'''
        return self.pega_producer.send_msg(bytes(msg, self.encode), bytes(key, self.encode))

    def send_msg_w_prj_token(self, msg, prj_token):
        '''send_msg_w_prj_token'''
        return self.pega_producer.send_msg_w_prj_token(bytes(msg, self.encode),
                                                       bytes(prj_token, self.encode))

    def send_gt_w_prj_token(self, ground_truth, prj_token):
        '''send_gt_w_prj_token'''
        return self.pega_producer.send_gt_w_prj_token(bytes(ground_truth, self.encode),
                                                      bytes(prj_token, self.encode))

    def send_file(self, path, key=''):
        '''send_file'''
        return self.pega_producer.send_file(bytes(path, self.encode), bytes(key, self.encode))

    def send_blob(self, raw, length, filename):
        '''send_blob'''
        return self.pega_producer.send_blob(bytes(raw), length, bytes(filename, self.encode))

    def send_log(self, path, key=''):
        '''send_log'''
        return self.pega_producer.send_log(bytes(path, self.encode), bytes(key, self.encode))

    def send_m2m_data(self, file_path, m2m_data):
        '''send_m2m_data'''
        return self.pega_producer.send_m2m_data(bytes(file_path, self.encode),
                                                bytes(m2m_data, self.encode))

    def send_m2m_data_w_prj_token(self, file_path, m2m_data, prj_token):
        '''send_m2m_data_w_prj_token'''
        return self.pega_producer.send_m2m_data_w_prj_token(bytes(file_path, self.encode),
                                                            bytes(m2m_data, self.encode),
                                                            bytes(prj_token, self.encode))

    def send_m2m_data_w_prj_token_ex(self, file_path, m2m_data, prj_token, dest):
        '''send_m2m_data_w_prj_token_ex'''
        return self.pega_producer.send_m2m_data_w_prj_token_ex(bytes(file_path, self.encode),
                                                            bytes(m2m_data, self.encode),
                                                            bytes(prj_token, self.encode),
                                                            dest)

    def send_ts_data(self, file_path, test_csv):
        '''send_ts_data'''
        return self.pega_producer.send_ts_data(bytes(file_path, self.encode),
                                               bytes(test_csv, self.encode))

    def send_ts_msg(self, message):
        '''send_ts_msg'''
        return self.pega_producer.send_ts_msg(bytes(message, self.encode))

    def send_rc_signal(self, message):
        '''send_rc_signal'''
        return self.pega_producer.send_rc_signal(bytes(message, self.encode))

    def get_token(self):
        '''get_token'''
        return self.pega_producer.get_token().decode(self.encode)

    def send_msg_w_token(self, msg, file_token):
        '''send_msg_w_token'''
        return self.pega_producer.send_msg_w_token(bytes(msg, self.encode),
                                                   bytes(file_token, self.encode))

    def send_file_w_token(self, file_path, file_token):
        '''send_file_w_token'''
        return self.pega_producer.send_file_w_token(bytes(file_path, self.encode),
                                                    bytes(file_token, self.encode))

    def destroy(self):
        '''destroy'''
        return self.pega_producer.destroy()
