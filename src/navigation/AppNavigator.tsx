import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../hooks/useAuth';
import { COLOR } from '../utils/Color';

// Import screens
import Prelogin from '../screens/prelogin/Prelogin';
import Login from '../screens/login/Login';
import Register from '../screens/register/Register';
import ForgotPassword from '../screens/forgot-password/ForgotPassword';
import NewsDetail from '../screens/home/NewsDetail';
import NewsList from '../screens/home/NewsList';
import ProductDetail from '../screens/mart/ProductDetail';
import Media from '../screens/media/Media';
import AboutUs from '../screens/about_us/AboutUs';
import Profile from '../screens/profile/Profile';
import EditProfile from '../screens/profile/EditProfile';
import Notification from '../screens/notification/Notification';
import NotificationDetail from '../screens/notification/NotificationDetail';
import Event from '../screens/event/Event';
import PPOB from '../screens/ppob/PPOB';
import Pulsa from '../screens/ppob/Pulsa';
import PaketData from '../screens/ppob/PaketData';
import ListrikPrabayar from '../screens/ppob/ListrikPrabayar';
import ListrikPascabayar from '../screens/ppob/ListrikPascabayar';
import AirPDAM from '../screens/ppob/AirPDAM';
import Internet from '../screens/ppob/Internet';
import TagihanBPJS from '../screens/ppob/TagihanBPJS';
import TagihanAngsuran from '../screens/ppob/TagihanAngsuran';
import TopupEmoney from '../screens/ppob/TopupEmoney';
import PajakDaerah from '../screens/ppob/PajakDaerah';
import NearMember from '../screens/near_member/NearMember';
import InteractionMenu from '../screens/interaction/InteractionMenu';
import ForumDiskusi from '../screens/interaction/ForumDiskusi';
import PollingSurvey from '../screens/interaction/PollingSurvey';
import Volunteer from '../screens/interaction/Volunteer';
import CreateDiscussion from '../screens/interaction/CreateDiscussion';
import DiscussionDetail from '../screens/interaction/DiscussionDetail';
import SOS from '../screens/sos/SOS';
import NotificationSettings from '../screens/notification/NotificationSettings';
import Cart from '../screens/mart/Cart';
import Checkout from '../screens/mart/Checkout';
import TransactionHistory from '../screens/mart/TransactionHistory';
import KYCVerification from '../screens/profile/KYCVerification';
import LengkapiKYC from '../screens/kyc/LengkapiKYC';
import SOSLiveChat from '../screens/sos/SOSLiveChat';
import Chat from '../screens/chat/Chat';
import Bantuan from '../screens/akun/Bantuan';
import Aspirasiku from '../screens/aspirasi/Aspirasiku';
import AspirasiHistory from '../screens/aspirasi/AspirasiHistory';

// Import Bottom Tab Navigator
import BottomTabNavigator from './BottomTabNavigator';

// Define navigation types
export type RootStackParamList = {
  Prelogin: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  MainApp: undefined;
  NewsDetail: { newsId: number; newsTitle: string; newsContent: string; newsImage: string };
  NewsList: undefined;
  ProductDetail: { productId?: number; productName?: string; productPrice?: number; productImage?: string };
  Media: undefined;
  AboutUs: undefined;
  Profile: undefined;
  EditProfile: undefined;
  Notification: undefined;
  NotificationDetail: { notificationId?: number; notification?: any; title?: string; content?: string };
  Event: undefined;
  PPOB: undefined;
  Pulsa: undefined;
  PaketData: undefined;
  ListrikPrabayar: undefined;
  ListrikPascabayar: undefined;
  AirPDAM: undefined;
  Internet: undefined;
  TagihanBPJS: undefined;
  TagihanAngsuran: undefined;
  TopupEmoney: undefined;
  PajakDaerah: undefined;
  NearMember: undefined;
  InteractionMenu: undefined;
  SOS: undefined;
  ForumDiskusi: undefined;
  PollingSurvey: undefined;
  Volunteer: undefined;
  CreateDiscussion: undefined;
  DiscussionDetail: { discussionId?: string };
  NotificationSettings: undefined;
  Cart: undefined;
  Checkout: { cartItems?: any[]; total?: number };
  TransactionHistory: undefined;
  KYCVerification: undefined;
  LengkapiKYC: undefined;
  SOSLiveChat: undefined;
  Chat: { userName: string; userStatus: string };
  Bantuan: undefined;
  Aspirasiku: undefined;
  AspirasiHistory: undefined;
};

// Create navigators
const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const { isAuthenticated, isGuest, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLOR.WHITE }}>
        <ActivityIndicator size="large" color={COLOR.PRIMARY} />
      </View>
    );
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {!isAuthenticated && !isGuest ? (
        <>
          <Stack.Screen name="Prelogin" component={Prelogin} />
          <Stack.Screen name="Login" component={Login} />
          <Stack.Screen name="Register" component={Register} />
          <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
        </>
      ) : (
        <>
          <Stack.Screen name="MainApp" component={BottomTabNavigator} />
          <Stack.Screen name="NewsDetail" component={NewsDetail} />
          <Stack.Screen name="NewsList" component={NewsList} />
          <Stack.Screen name="ProductDetail" component={ProductDetail} />
          <Stack.Screen name="Media" component={Media} />
          <Stack.Screen name="AboutUs" component={AboutUs} />
          <Stack.Screen name="Profile" component={Profile} />
          <Stack.Screen name="EditProfile" component={EditProfile} />
          <Stack.Screen name="Notification" component={Notification} />
          <Stack.Screen name="NotificationDetail" component={NotificationDetail} />
          <Stack.Screen name="Event" component={Event} />
          <Stack.Screen name="PPOB" component={PPOB} />
          <Stack.Screen name="Pulsa" component={Pulsa} />
          <Stack.Screen name="PaketData" component={PaketData} />
          <Stack.Screen name="ListrikPrabayar" component={ListrikPrabayar} />
          <Stack.Screen name="ListrikPascabayar" component={ListrikPascabayar} />
          <Stack.Screen name="AirPDAM" component={AirPDAM} />
          <Stack.Screen name="Internet" component={Internet} />
          <Stack.Screen name="TagihanBPJS" component={TagihanBPJS} />
          <Stack.Screen name="TagihanAngsuran" component={TagihanAngsuran} />
          <Stack.Screen name="TopupEmoney" component={TopupEmoney} />
          <Stack.Screen name="PajakDaerah" component={PajakDaerah} />
          <Stack.Screen name="NearMember" component={NearMember} />
          <Stack.Screen name="InteractionMenu" component={InteractionMenu} />
          <Stack.Screen name="SOS" component={SOS} />
          <Stack.Screen name="ForumDiskusi" component={ForumDiskusi} />
          <Stack.Screen name="PollingSurvey" component={PollingSurvey} />
          <Stack.Screen name="Volunteer" component={Volunteer} />
          <Stack.Screen name="CreateDiscussion" component={CreateDiscussion} />
          <Stack.Screen name="DiscussionDetail" component={DiscussionDetail} />
          <Stack.Screen name="NotificationSettings" component={NotificationSettings} />
          <Stack.Screen name="Cart" component={Cart} />
          <Stack.Screen name="Checkout" component={Checkout} />
          <Stack.Screen name="TransactionHistory" component={TransactionHistory} />
          <Stack.Screen name="KYCVerification" component={KYCVerification} />
          <Stack.Screen name="LengkapiKYC" component={LengkapiKYC} />
          <Stack.Screen name="SOSLiveChat" component={SOSLiveChat} />
          <Stack.Screen name="Chat" component={Chat} />
          <Stack.Screen name="Bantuan" component={Bantuan} />
          <Stack.Screen name="Aspirasiku" component={Aspirasiku} />
          <Stack.Screen name="AspirasiHistory" component={AspirasiHistory} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
